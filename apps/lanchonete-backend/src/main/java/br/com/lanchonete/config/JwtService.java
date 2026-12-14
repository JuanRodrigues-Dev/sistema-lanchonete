package br.com.lanchonete.config;

import br.com.lanchonete.model.entity.Usuario;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Service
public class JwtService {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final String HEADER_JSON = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
    private static final Base64.Encoder BASE64_URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder BASE64_URL_DECODER = Base64.getUrlDecoder();
    private static final String EXPECTED_HEADER_ENCODED =
            BASE64_URL_ENCODER.encodeToString(HEADER_JSON.getBytes(StandardCharsets.UTF_8));
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final byte[] secretBytes;
    private final long accessExpirationSeconds;
    private final long refreshExpirationSeconds;
    private final ObjectMapper objectMapper;

    public JwtService(
            @Value("${lanchonete.jwt.secret}") String secret,
            @Value("${lanchonete.jwt.access-expiration-seconds:900}") long accessExpirationSeconds,
            @Value("${lanchonete.jwt.refresh-expiration-seconds:604800}") long refreshExpirationSeconds,
            ObjectMapper objectMapper
    ) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException("JWT_SECRET deve ter pelo menos 32 bytes.");
        }
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.accessExpirationSeconds = accessExpirationSeconds;
        this.refreshExpirationSeconds = refreshExpirationSeconds;
        this.objectMapper = objectMapper;
    }

    public String gerarAccessToken(Usuario usuario) {
        Instant agora = Instant.now();
        Instant expiraEm = agora.plusSeconds(accessExpirationSeconds);

        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", usuario.getLogin());
        claims.put("uid", usuario.getId());
        claims.put("role", usuario.getPapel().name());
        claims.put("iat", agora.getEpochSecond());
        claims.put("exp", expiraEm.getEpochSecond());

        String headerEncoded = BASE64_URL_ENCODER.encodeToString(HEADER_JSON.getBytes(StandardCharsets.UTF_8));
        String payloadJson = objectMapper.writeValueAsString(claims);
        String payloadEncoded = BASE64_URL_ENCODER.encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
        String signingInput = headerEncoded + "." + payloadEncoded;
        String signature = assinar(signingInput);
        return signingInput + "." + signature;
    }

    public Optional<TokenClaims> validarAccessToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        String[] partes = token.split("\\.");
        if (partes.length != 3) {
            return Optional.empty();
        }
        if (!MessageDigest.isEqual(
                EXPECTED_HEADER_ENCODED.getBytes(StandardCharsets.UTF_8),
                partes[0].getBytes(StandardCharsets.UTF_8)
        )) {
            return Optional.empty();
        }

        String signingInput = partes[0] + "." + partes[1];
        String expectedSignature = assinar(signingInput);
        if (!MessageDigest.isEqual(
                expectedSignature.getBytes(StandardCharsets.UTF_8),
                partes[2].getBytes(StandardCharsets.UTF_8)
        )) {
            return Optional.empty();
        }

        try {
            byte[] payloadBytes = BASE64_URL_DECODER.decode(partes[1]);
            Map<String, Object> claims = objectMapper.readValue(payloadBytes, new TypeReference<>() {});

            Object subObj = claims.get("sub");
            Object uidObj = claims.get("uid");
            Object roleObj = claims.get("role");
            Object expObj = claims.get("exp");

            if (!(subObj instanceof String login)
                    || !(uidObj instanceof Number uidNum)
                    || !(roleObj instanceof String role)
                    || !(expObj instanceof Number expNum)) {
                return Optional.empty();
            }

            Instant exp = Instant.ofEpochSecond(expNum.longValue());
            if (exp.isBefore(Instant.now())) {
                return Optional.empty();
            }

            return Optional.of(new TokenClaims(uidNum.longValue(), login, role, exp));
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    public String gerarRefreshTokenOpaco() {
        byte[] bytes = new byte[48];
        SECURE_RANDOM.nextBytes(bytes);
        return BASE64_URL_ENCODER.encodeToString(bytes);
    }

    public String hashRefreshToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Algoritmo SHA-256 indisponível.", ex);
        }
    }

    public Instant calcularExpiracaoRefreshToken() {
        return Instant.now().plusSeconds(refreshExpirationSeconds);
    }

    private String assinar(String signingInput) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secretBytes, HMAC_ALGORITHM));
            byte[] signature = mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));
            return BASE64_URL_ENCODER.encodeToString(signature);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Falha ao assinar JWT com HmacSHA256.", ex);
        }
    }

    public record TokenClaims(Long usuarioId, String login, String role, Instant expiraEm) {
    }
}
