package br.com.lanchonete.service;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public final class TelefoneUtils {

    private TelefoneUtils() {
    }

    public static String normalizarObrigatorio(String telefone) {
        if (telefone == null) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT, "O telefone do cliente é obrigatório.");
        }
        String digitos = telefone.replaceAll("\\D", "");
        if (digitos.length() < 10 || digitos.length() > 15) {
            throw new ResponseStatusException(
                    HttpStatus.UNPROCESSABLE_CONTENT,
                    "Informe um telefone válido com DDD (10 a 15 dígitos)."
            );
        }
        return digitos;
    }

    public static String extrairSomenteDigitos(String telefone) {
        return telefone == null ? "" : telefone.replaceAll("\\D", "");
    }
}
