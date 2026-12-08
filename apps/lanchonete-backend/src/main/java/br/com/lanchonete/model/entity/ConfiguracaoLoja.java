package br.com.lanchonete.model.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "configuracao_loja")
public class ConfiguracaoLoja {

    public static final Long SINGLETON_ID = 1L;

    @Id
    private Long id = SINGLETON_ID;

    @Column(name = "loja_aberta", nullable = false)
    private boolean lojaAberta = true;

    @Column(name = "taxa_entrega_padrao", nullable = false, precision = 10, scale = 2)
    private BigDecimal taxaEntregaPadrao = new BigDecimal("5.00");

    @Column(name = "tempo_estimado_minutos", nullable = false)
    private Integer tempoEstimadoMinutos = 40;

    @Column(name = "whatsapp_loja", length = 20)
    private String whatsappLoja;

    @Column(name = "atualizado_em", nullable = false)
    private Instant atualizadoEm;

    public ConfiguracaoLoja() {
    }

    public ConfiguracaoLoja(
            boolean lojaAberta,
            BigDecimal taxaEntregaPadrao,
            Integer tempoEstimadoMinutos,
            String whatsappLoja
    ) {
        this.id = SINGLETON_ID;
        this.lojaAberta = lojaAberta;
        this.taxaEntregaPadrao = taxaEntregaPadrao;
        this.tempoEstimadoMinutos = tempoEstimadoMinutos;
        this.whatsappLoja = whatsappLoja;
        this.atualizadoEm = Instant.now();
    }

    @PrePersist
    @PreUpdate
    void atualizarTimestamp() {
        this.atualizadoEm = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public boolean isLojaAberta() {
        return lojaAberta;
    }

    public void setLojaAberta(boolean lojaAberta) {
        this.lojaAberta = lojaAberta;
    }

    public BigDecimal getTaxaEntregaPadrao() {
        return taxaEntregaPadrao;
    }

    public void setTaxaEntregaPadrao(BigDecimal taxaEntregaPadrao) {
        this.taxaEntregaPadrao = taxaEntregaPadrao;
    }

    public Integer getTempoEstimadoMinutos() {
        return tempoEstimadoMinutos;
    }

    public void setTempoEstimadoMinutos(Integer tempoEstimadoMinutos) {
        this.tempoEstimadoMinutos = tempoEstimadoMinutos;
    }

    public String getWhatsappLoja() {
        return whatsappLoja;
    }

    public void setWhatsappLoja(String whatsappLoja) {
        this.whatsappLoja = whatsappLoja;
    }

    public Instant getAtualizadoEm() {
        return atualizadoEm;
    }
}
