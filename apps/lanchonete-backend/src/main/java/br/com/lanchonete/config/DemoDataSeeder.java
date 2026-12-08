package br.com.lanchonete.config;

import br.com.lanchonete.model.entity.PapelUsuario;
import br.com.lanchonete.model.entity.Usuario;
import br.com.lanchonete.repository.UsuarioRepository;
import java.time.LocalDate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Profile("dev")
public class DemoDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    private static final String SENHA_DEMO = "Lanche123!";

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;

    public DemoDataSeeder(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            JdbcTemplate jdbcTemplate
    ) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {
        criarUsuarioSeNaoExistir("Administrador Demo", "admin.demo", PapelUsuario.ADMIN);
        criarUsuarioSeNaoExistir("Atendente Demo", "atendente.demo", PapelUsuario.ATENDENTE);
        criarUsuarioSeNaoExistir("Balcão Demo", "balcao.demo", PapelUsuario.BALCAO);
        criarUsuarioSeNaoExistir("Cozinha Demo", "cozinha.demo", PapelUsuario.COZINHA);

        garantirConfiguracaoLoja();
        garantirCatalogoDemo();
        garantirCupomDemo();

        log.info("DemoDataSeeder (perfil dev) verificado com sucesso.");
    }

    private void criarUsuarioSeNaoExistir(String nome, String login, PapelUsuario papel) {
        if (!usuarioRepository.existsByLogin(login)) {
            Usuario usuario = new Usuario(nome, login, passwordEncoder.encode(SENHA_DEMO), papel);
            usuarioRepository.save(usuario);
        }
    }

    private void garantirConfiguracaoLoja() {
        jdbcTemplate.update("""
                INSERT INTO configuracao_loja (id, loja_aberta, taxa_entrega_padrao, tempo_estimado_minutos, whatsapp_loja)
                VALUES (1, TRUE, 5.00, 40, '83999990000')
                ON CONFLICT (id) DO NOTHING
                """);
    }

    private void garantirCatalogoDemo() {
        String[] categorias = {"Hambúrgueres", "Porções", "Bebidas", "Sobremesas"};
        for (String cat : categorias) {
            jdbcTemplate.update(
                    "INSERT INTO categoria (nome) VALUES (?) ON CONFLICT (nome) DO NOTHING",
                    cat
            );
        }

        Integer totalProdutos = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM produto", Integer.class);
        if (totalProdutos != null && totalProdutos > 0) {
            return;
        }

        inserirProduto("Explosão Clássico", "Pão brioche, blend 160g na brasa, queijo cheddar cremoso, alface americana, tomate e molho da casa.", 24.90, "Hambúrgueres");
        inserirProduto("Explosão Duplo Bacon", "Dois blends de 150g, dobro de cheddar, bacon crocante caramelizado e maionese defumada.", 34.90, "Hambúrgueres");
        inserirProduto("Batata Explosão com Cheddar", "Porção generosa de batatas rústicas com creme de cheddar e farofa de bacon.", 22.00, "Porções");
        inserirProduto("Anéis de Cebola Crocantes", "Porção com 10 anéis empanados acompanhados de molho barbecue artesanal.", 18.50, "Porções");
        inserirProduto("Refrigerante Lata 350ml", "Gelado na medida certa (Coca-Cola, Guaraná ou Fanta).", 6.50, "Bebidas");
        inserirProduto("Milkshake de Ovomaltine 400ml", "Sorvete de baunilha batido com Ovomaltine crocante e calda de chocolate.", 17.90, "Sobremesas");
    }

    private void inserirProduto(String nome, String descricao, double preco, String nomeCategoria) {
        jdbcTemplate.update("""
                INSERT INTO produto (nome, descricao, preco, disponivel, categoria_id)
                SELECT ?, ?, ?, TRUE, id FROM categoria WHERE nome = ?
                """, nome, descricao, preco, nomeCategoria);
    }

    private void garantirCupomDemo() {
        LocalDate inicio = LocalDate.now().minusDays(1);
        LocalDate validade = LocalDate.now().plusMonths(6);
        jdbcTemplate.update("""
                INSERT INTO cupom (codigo, tipo_desconto, valor_desconto, data_inicio, data_validade, valor_minimo_pedido, status)
                VALUES ('DEMO10', 'PERCENTUAL', 10.00, ?, ?, 20.00, 'ATIVO')
                ON CONFLICT (codigo) DO NOTHING
                """, inicio, validade);
    }
}
