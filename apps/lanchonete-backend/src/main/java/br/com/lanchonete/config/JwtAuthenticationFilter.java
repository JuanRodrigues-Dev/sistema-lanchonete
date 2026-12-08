package br.com.lanchonete.config;

import br.com.lanchonete.model.entity.Usuario;
import br.com.lanchonete.repository.UsuarioRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtService jwtService;
    private final UsuarioRepository usuarioRepository;

    public JwtAuthenticationFilter(JwtService jwtService, UsuarioRepository usuarioRepository) {
        this.jwtService = jwtService;
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");

        if (authHeader != null && authHeader.startsWith(BEARER_PREFIX)
                && SecurityContextHolder.getContext().getAuthentication() == null) {
            String token = authHeader.substring(BEARER_PREFIX.length()).trim();
            Optional<JwtService.TokenClaims> claimsOpt = jwtService.validarAccessToken(token);

            if (claimsOpt.isPresent()) {
                JwtService.TokenClaims claims = claimsOpt.get();
                Optional<Usuario> usuarioOpt = usuarioRepository.findById(claims.usuarioId());

                if (usuarioOpt.isPresent() && usuarioOpt.get().isAtivo()) {
                    Usuario usuario = usuarioOpt.get();
                    UsuarioPrincipal principal = new UsuarioPrincipal(
                            usuario.getId(),
                            usuario.getLogin(),
                            usuario.getNome(),
                            usuario.getPapel()
                    );
                    var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + usuario.getPapel().name()));
                    var authentication = new UsernamePasswordAuthenticationToken(principal, null, authorities);
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                }
            }
        }

        filterChain.doFilter(request, response);
    }
}
