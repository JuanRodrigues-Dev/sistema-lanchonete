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
        String[] categorias = {"Hambúrgueres", "Combos", "Porções", "Bebidas", "Sobremesas"};
        for (String cat : categorias) {
            jdbcTemplate.update(
                    "INSERT INTO categoria (nome) VALUES (?) ON CONFLICT (nome) DO NOTHING",
                    cat
            );
        }

        garantirProdutoDemo(
                "Explosão Clássico",
                "Pão brioche, blend 160g na brasa, queijo cheddar cremoso, alface americana, tomate e molho da casa.",
                "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=640&q=80",
                24.90,
                "Hambúrgueres"
        );
        garantirProdutoDemo(
                "X-Bacon Supremo",
                "Blend artesanal 180g, fatias generosas de bacon crocante, queijo prato derretido e molho especial.",
                "https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=640&q=80",
                29.90,
                "Hambúrgueres"
        );
        garantirProdutoDemo(
                "Explosão Duplo Bacon",
                "Dois blends de 150g, dobro de cheddar, bacon crocante caramelizado e maionese defumada.",
                "/images/hero-burger-explosao.jpg",
                34.90,
                "Hambúrgueres"
        );
        garantirProdutoDemo(
                "X-Frango Crocante",
                "Filé de peito de frango empanado super crocante, queijo derretido, alface fresca e maionese de ervas.",
                "https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=640&q=80",
                27.90,
                "Hambúrgueres"
        );
        garantirProdutoDemo(
                "Combo Explosão Individual",
                "X-Bacon Supremo + batata frita crocante individual + refrigerante gelado 350ml.",
                "/images/combo-especial-explosao.jpg",
                39.90,
                "Combos"
        );
        garantirProdutoDemo(
                "Combo Duplo na Brasa",
                "2 Explosão Clássico + porção média de batatas rústicas com cheddar + 2 refrigerantes lata.",
                "/images/combo-especial-explosao.jpg",
                68.90,
                "Combos"
        );
        garantirProdutoDemo(
                "Batata Explosão com Cheddar",
                "Porção generosa de batatas rústicas com creme de cheddar e farofa de bacon.",
                "https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=640&q=80",
                22.00,
                "Porções"
        );
        garantirProdutoDemo(
                "Anéis de Cebola Crocantes",
                "Porção com 10 anéis empanados acompanhados de molho barbecue artesanal.",
                "https://images.unsplash.com/photo-1639024471283-03518883512d?auto=format&fit=crop&w=640&q=80",
                18.50,
                "Porções"
        );
        garantirProdutoDemo(
                "Refrigerante Lata 350ml",
                "Gelado na medida certa (Coca-Cola, Guaraná ou Fanta).",
                "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=640&q=80",
                6.50,
                "Bebidas"
        );
        garantirProdutoDemo(
                "Milkshake de Ovomaltine 400ml",
                "Sorvete de baunilha batido com Ovomaltine crocante e calda de chocolate.",
                "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=640&q=80",
                17.90,
                "Sobremesas"
        );
    }

    private void garantirProdutoDemo(
            String nome,
            String descricao,
            String fotoUrl,
            double preco,
            String nomeCategoria
    ) {
        Integer existente = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM produto WHERE LOWER(nome) = LOWER(?)",
                Integer.class,
                nome
        );

        if (existente != null && existente > 0) {
            jdbcTemplate.update(
                    "UPDATE produto SET foto_url = ? WHERE LOWER(nome) = LOWER(?) AND (foto_url IS NULL OR foto_url = '')",
                    fotoUrl,
                    nome
            );
            return;
        }

        jdbcTemplate.update("""
                INSERT INTO produto (nome, descricao, foto_url, preco, disponivel, categoria_id)
                SELECT ?, ?, ?, ?, TRUE, id FROM categoria WHERE nome = ?
                """, nome, descricao, fotoUrl, preco, nomeCategoria);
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
