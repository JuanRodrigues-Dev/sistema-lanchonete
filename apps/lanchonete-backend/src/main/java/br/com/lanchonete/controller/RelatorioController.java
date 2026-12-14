package br.com.lanchonete.controller;

import br.com.lanchonete.model.dto.RelatorioVendasResponse;
import br.com.lanchonete.service.RelatorioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/relatorios")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Relatórios (Admin)", description = "Indicadores financeiros, ticket médio, distribuição por modalidade/pagamento e últimos pedidos (UC33)")
public class RelatorioController {

    private final RelatorioService relatorioService;

    public RelatorioController(RelatorioService relatorioService) {
        this.relatorioService = relatorioService;
    }

    @GetMapping
    @Operation(
            summary = "Consultar relatório gerencial de vendas por período (UC33)",
            security = @SecurityRequirement(name = "bearerAuth")
    )
    public ResponseEntity<RelatorioVendasResponse> consultar(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim
    ) {
        return ResponseEntity.ok(relatorioService.gerarRelatorio(dataInicio, dataFim));
    }
}
