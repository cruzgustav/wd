/**
 * Block Definitions — System-level registry of available block types for the page builder.
 *
 * Each block type defines:
 * - defaultProps: Default configuration values
 * - variations: Different visual/behavioral presets the user can choose
 * - configSchema: Describes editable properties for the admin UI
 *
 * When a block is placed on a page (PageSection), its effective config is:
 *   block.defaultProps ← variation.props ← section.props
 * (later values override earlier ones)
 */

export interface BlockVariation {
  id: string
  name: string
  description: string
  thumbnail?: string
  props: Record<string, any>
}

export interface ConfigField {
  key: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'color' | 'select' | 'boolean' | 'image' | 'json' | 'slider'
  options?: { label: string; value: string }[]
  defaultValue?: any
  min?: number
  max?: number
  step?: number
  group?: string  // Grouping for admin UI tabs
}

export interface BlockDefinitionData {
  type: string
  name: string
  description: string
  category: 'header' | 'content' | 'products' | 'social-proof' | 'footer' | 'layout' | 'custom'
  icon: string
  defaultProps: Record<string, any>
  variations: BlockVariation[]
  configSchema: ConfigField[]
}

// ─── ALL SYSTEM BLOCK DEFINITIONS ─────────────────────────────────────

export const SYSTEM_BLOCK_DEFINITIONS: BlockDefinitionData[] = [
  // ─── HEADER BLOCKS ───────────────────────────────────────
  {
    type: 'announcement-bar',
    name: 'Barra de Anúncio',
    description: 'Barra fixa no topo com mensagem de destaque, promoção ou aviso.',
    category: 'header',
    icon: 'Megaphone',
    defaultProps: {
      text: 'Frete grátis para todo Brasil!',
      bgColor: '#000000',
      textColor: '#FFFFFF',
      link: '',
      dismissible: true,
      fontSize: '13px',
    },
    variations: [
      { id: 'simple', name: 'Simples', description: 'Texto centralizado com fundo sólido', props: {} },
      { id: 'gradient', name: 'Gradiente', description: 'Fundo com gradiente colorido', props: { bgGradient: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)' } },
      { id: 'marquee', name: 'Marquee', description: 'Texto rolando continuamente', props: { scroll: true } },
      { id: 'countdown', name: 'Contagem Regressiva', description: 'Barra com timer de contagem regressiva', props: { countdownDate: '2025-12-31T23:59:59', countdownText: 'Oferta acaba em:' } },
    ],
    configSchema: [
      { key: 'text', label: 'Texto', type: 'text', group: 'Conteúdo' },
      { key: 'link', label: 'Link', type: 'text', group: 'Conteúdo' },
      { key: 'dismissible', label: 'Permitir fechar', type: 'boolean', group: 'Conteúdo' },
      { key: 'bgColor', label: 'Cor de fundo', type: 'color', group: 'Estilo' },
      { key: 'textColor', label: 'Cor do texto', type: 'color', group: 'Estilo' },
      { key: 'fontSize', label: 'Tamanho da fonte', type: 'select', options: [{ label: 'Pequeno', value: '12px' }, { label: 'Médio', value: '13px' }, { label: 'Grande', value: '15px' }], group: 'Estilo' },
    ],
  },
  {
    type: 'header',
    name: 'Cabeçalho',
    description: 'Cabeçalho da loja com logo, navegação, busca e ícones de ação (carrinho, favoritos, conta).',
    category: 'header',
    icon: 'PanelTop',
    defaultProps: {
      style: 'standard',         // standard, centered, minimal, split
      showSearch: true,
      showCart: true,
      showFavorites: true,
      showAccount: true,
      sticky: true,
      logoHeight: '40px',
      navItems: [],              // [{label, href}]
      transparent: false,        // For hero overlay effect
    },
    variations: [
      { id: 'standard', name: 'Padrão', description: 'Logo à esquerda, nav no centro, ações à direita', props: { style: 'standard' } },
      { id: 'centered', name: 'Centralizado', description: 'Logo no centro, nav abaixo', props: { style: 'centered' } },
      { id: 'minimal', name: 'Minimalista', description: 'Apenas logo e ícones, sem nav', props: { style: 'minimal' } },
      { id: 'split', name: 'Dividido', description: 'Logo no centro, nav e ações nas laterais', props: { style: 'split' } },
      { id: 'transparent', name: 'Transparente', description: 'Fundo transparente sobre o hero banner', props: { transparent: true } },
    ],
    configSchema: [
      { key: 'style', label: 'Estilo', type: 'select', options: [{ label: 'Padrão', value: 'standard' }, { label: 'Centralizado', value: 'centered' }, { label: 'Minimalista', value: 'minimal' }, { label: 'Dividido', value: 'split' }], group: 'Layout' },
      { key: 'sticky', label: 'Fixar no topo', type: 'boolean', group: 'Layout' },
      { key: 'transparent', label: 'Transparente sobre hero', type: 'boolean', group: 'Layout' },
      { key: 'logoHeight', label: 'Altura do logo', type: 'select', options: [{ label: 'Pequeno', value: '30px' }, { label: 'Médio', value: '40px' }, { label: 'Grande', value: '56px' }], group: 'Layout' },
      { key: 'showSearch', label: 'Mostrar busca', type: 'boolean', group: 'Elementos' },
      { key: 'showCart', label: 'Mostrar carrinho', type: 'boolean', group: 'Elementos' },
      { key: 'showFavorites', label: 'Mostrar favoritos', type: 'boolean', group: 'Elementos' },
      { key: 'showAccount', label: 'Mostrar conta', type: 'boolean', group: 'Elementos' },
      { key: 'navItems', label: 'Itens de navegação', type: 'json', group: 'Conteúdo' },
    ],
  },

  // ─── HERO / BANNER BLOCKS ────────────────────────────────
  {
    type: 'hero-banner',
    name: 'Hero Banner',
    description: 'Banner principal com imagem de fundo, título, subtítulo e botão CTA. O destaque da página inicial.',
    category: 'content',
    icon: 'Image',
    defaultProps: {
      image: '',
      title: 'Bem-vindo à nossa loja',
      subtitle: 'Encontre os melhores produtos com os melhores preços',
      ctaText: 'Comprar agora',
      ctaLink: '',
      ctaStyle: 'primary',         // primary, outline, white
      overlay: true,
      overlayOpacity: 0.4,
      height: '400px',             // auto, 300px, 400px, 500px, 600px, 100vh
      textAlign: 'left',           // left, center, right
      parallax: false,
      badge: '',                   // Optional badge text (e.g. "NOVO", "SALE")
    },
    variations: [
      { id: 'classic', name: 'Clássico', description: 'Texto sobre imagem com overlay escuro', props: { overlay: true, overlayOpacity: 0.5, textAlign: 'center' } },
      { id: 'split', name: 'Dividido', description: 'Imagem de um lado, texto do outro', props: { splitLayout: true, height: '500px' } },
      { id: 'fullscreen', name: 'Tela Cheia', description: 'Banner ocupando toda a altura da tela', props: { height: '100vh' } },
      { id: 'minimal', name: 'Minimalista', description: 'Sem overlay, texto discreto', props: { overlay: false, textAlign: 'left', height: '300px' } },
      { id: 'video', name: 'Vídeo Background', description: 'Vídeo como fundo ao invés de imagem', props: { videoUrl: '', overlay: true, overlayOpacity: 0.3 } },
      { id: 'slideshow', name: 'Slideshow', description: 'Múltiplos banners com autoplay', props: { slides: [], autoplay: true, interval: 5000 } },
      { id: 'split-reverse', name: 'Dividido Invertido', description: 'Texto à esquerda, imagem à direita', props: { splitLayout: true, splitReverse: true, height: '500px' } },
    ],
    configSchema: [
      { key: 'image', label: 'Imagem de fundo', type: 'image', group: 'Mídia' },
      { key: 'videoUrl', label: 'URL do vídeo', type: 'text', group: 'Mídia' },
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'subtitle', label: 'Subtítulo', type: 'textarea', group: 'Conteúdo' },
      { key: 'ctaText', label: 'Texto do botão', type: 'text', group: 'Conteúdo' },
      { key: 'ctaLink', label: 'Link do botão', type: 'text', group: 'Conteúdo' },
      { key: 'ctaStyle', label: 'Estilo do botão', type: 'select', options: [{ label: 'Primário', value: 'primary' }, { label: 'Outline', value: 'outline' }, { label: 'Branco', value: 'white' }], group: 'Conteúdo' },
      { key: 'badge', label: 'Badge (texto)', type: 'text', group: 'Conteúdo' },
      { key: 'height', label: 'Altura', type: 'select', options: [{ label: 'Auto', value: 'auto' }, { label: '300px', value: '300px' }, { label: '400px', value: '400px' }, { label: '500px', value: '500px' }, { label: '600px', value: '600px' }, { label: 'Tela cheia', value: '100vh' }], group: 'Layout' },
      { key: 'textAlign', label: 'Alinhamento do texto', type: 'select', options: [{ label: 'Esquerda', value: 'left' }, { label: 'Centro', value: 'center' }, { label: 'Direita', value: 'right' }], group: 'Layout' },
      { key: 'overlay', label: 'Overlay escuro', type: 'boolean', group: 'Estilo' },
      { key: 'overlayOpacity', label: 'Opacidade do overlay', type: 'slider', min: 0, max: 1, step: 0.1, group: 'Estilo' },
      { key: 'parallax', label: 'Efeito parallax', type: 'boolean', group: 'Estilo' },
    ],
  },
  {
    type: 'banner-strip',
    name: 'Faixa de Banner',
    description: 'Faixa horizontal com imagem e texto, ideal para promoções e coleções.',
    category: 'content',
    icon: 'RectangleHorizontal',
    defaultProps: {
      image: '',
      title: 'Coleção Verão',
      subtitle: '',
      ctaText: 'Ver mais',
      ctaLink: '',
      height: '200px',
      overlay: true,
    },
    variations: [
      { id: 'simple', name: 'Simples', description: 'Imagem com texto centralizado', props: {} },
      { id: 'dual', name: 'Duplo', description: 'Dois banners lado a lado', props: { secondImage: '', secondTitle: '', secondCtaText: '', secondCtaLink: '' } },
      { id: 'triple', name: 'Triplo', description: 'Três banners em grade', props: { items: [{}, {}, {}] } },
    ],
    configSchema: [
      { key: 'image', label: 'Imagem', type: 'image', group: 'Mídia' },
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'subtitle', label: 'Subtítulo', type: 'text', group: 'Conteúdo' },
      { key: 'ctaText', label: 'Texto do botão', type: 'text', group: 'Conteúdo' },
      { key: 'ctaLink', label: 'Link do botão', type: 'text', group: 'Conteúdo' },
      { key: 'height', label: 'Altura', type: 'select', options: [{ label: '200px', value: '200px' }, { label: '300px', value: '300px' }, { label: '400px', value: '400px' }], group: 'Layout' },
      { key: 'overlay', label: 'Overlay', type: 'boolean', group: 'Estilo' },
    ],
  },

  // ─── PRODUCT BLOCKS ──────────────────────────────────────
  {
    type: 'products-grid',
    name: 'Grade de Produtos',
    description: 'Exibe produtos em grade com filtros. Pode mostrar destaques, novidades, ou todos.',
    category: 'products',
    icon: 'LayoutGrid',
    defaultProps: {
      source: 'all',             // all, featured, new, category, collection
      categoryId: '',
      collectionId: '',
      title: 'Nossos Produtos',
      subtitle: '',
      columns: 4,                // 2, 3, 4, 5
      rows: 3,                   // How many rows to show initially
      gap: 'normal',             // compact, normal, spacious
      cardStyle: 'card',         // card, elevated, minimal, list
      showBadge: true,
      showQuickAdd: true,
      showPrice: true,
      showComparePrice: true,
      showAddToCart: true,
      imageAspectRatio: '1/1',   // 1/1, 4/3, 3/4, 16/9
      loadMore: true,            // Show "Load more" button
      sortBy: 'createdAt',       // createdAt, price, name, random
      sortOrder: 'desc',
    },
    variations: [
      { id: 'default', name: 'Padrão', description: 'Grade 4 colunas com cards', props: { columns: 4 } },
      { id: 'compact', name: 'Compacto', description: '5 colunas, espaçamento reduzido', props: { columns: 5, gap: 'compact', cardStyle: 'minimal' } },
      { id: 'large', name: 'Grande', description: '3 colunas, cards grandes', props: { columns: 3, imageAspectRatio: '3/4' } },
      { id: 'list', name: 'Lista', description: 'Layout horizontal em lista', props: { columns: 1, cardStyle: 'list' } },
      { id: 'featured', name: 'Destaques', description: 'Apenas produtos em destaque', props: { source: 'featured', title: 'Produtos em Destaque' } },
      { id: 'new-arrivals', name: 'Novidades', description: 'Apenas produtos novos', props: { source: 'new', title: 'Novidades', sortBy: 'createdAt' } },
      { id: 'carousel', name: 'Carrossel', description: 'Produtos em carrossel horizontal', props: { carousel: true, columns: 4 } },
    ],
    configSchema: [
      { key: 'source', label: 'Origem', type: 'select', options: [{ label: 'Todos', value: 'all' }, { label: 'Destaques', value: 'featured' }, { label: 'Novidades', value: 'new' }, { label: 'Categoria', value: 'category' }, { label: 'Coleção', value: 'collection' }], group: 'Conteúdo' },
      { key: 'categoryId', label: 'ID da Categoria', type: 'text', group: 'Conteúdo' },
      { key: 'collectionId', label: 'ID da Coleção', type: 'text', group: 'Conteúdo' },
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'subtitle', label: 'Subtítulo', type: 'text', group: 'Conteúdo' },
      { key: 'columns', label: 'Colunas', type: 'select', options: [{ label: '2', value: '2' }, { label: '3', value: '3' }, { label: '4', value: '4' }, { label: '5', value: '5' }], group: 'Layout' },
      { key: 'rows', label: 'Linhas', type: 'number', min: 1, max: 10, group: 'Layout' },
      { key: 'gap', label: 'Espaçamento', type: 'select', options: [{ label: 'Compacto', value: 'compact' }, { label: 'Normal', value: 'normal' }, { label: 'Espaçoso', value: 'spacious' }], group: 'Layout' },
      { key: 'cardStyle', label: 'Estilo do card', type: 'select', options: [{ label: 'Card', value: 'card' }, { label: 'Elevado', value: 'elevated' }, { label: 'Minimal', value: 'minimal' }, { label: 'Lista', value: 'list' }], group: 'Estilo' },
      { key: 'imageAspectRatio', label: 'Proporção da imagem', type: 'select', options: [{ label: '1:1', value: '1/1' }, { label: '4:3', value: '4/3' }, { label: '3:4', value: '3/4' }, { label: '16:9', value: '16/9' }], group: 'Estilo' },
      { key: 'showBadge', label: 'Mostrar badges', type: 'boolean', group: 'Elementos' },
      { key: 'showQuickAdd', label: 'Botão rápido', type: 'boolean', group: 'Elementos' },
      { key: 'showPrice', label: 'Mostrar preço', type: 'boolean', group: 'Elementos' },
      { key: 'showComparePrice', label: 'Mostrar preço comparativo', type: 'boolean', group: 'Elementos' },
      { key: 'showAddToCart', label: 'Botão adicionar', type: 'boolean', group: 'Elementos' },
      { key: 'loadMore', label: 'Botão carregar mais', type: 'boolean', group: 'Elementos' },
      { key: 'sortBy', label: 'Ordenar por', type: 'select', options: [{ label: 'Mais recentes', value: 'createdAt' }, { label: 'Preço', value: 'price' }, { label: 'Nome', value: 'name' }, { label: 'Aleatório', value: 'random' }], group: 'Ordenação' },
      { key: 'sortOrder', label: 'Direção', type: 'select', options: [{ label: 'Decrescente', value: 'desc' }, { label: 'Crescente', value: 'asc' }], group: 'Ordenação' },
    ],
  },
  {
    type: 'product-showcase',
    name: 'Vitrine de Produto',
    description: 'Destaque para um único produto com galeria, variantes e descrição detalhada.',
    category: 'products',
    icon: 'ShoppingBag',
    defaultProps: {
      productId: '',
      layout: 'left-image',       // left-image, right-image, center
      showGallery: true,
      showVariants: true,
      showAddToCart: true,
      showDescription: true,
      showPrice: true,
      showStock: true,
    },
    variations: [
      { id: 'left-image', name: 'Imagem à Esquerda', description: 'Galeria à esquerda, detalhes à direita', props: { layout: 'left-image' } },
      { id: 'right-image', name: 'Imagem à Direita', description: 'Detalhes à esquerda, galeria à direita', props: { layout: 'right-image' } },
      { id: 'centered', name: 'Centralizado', description: 'Galeria acima, detalhes abaixo', props: { layout: 'center' } },
    ],
    configSchema: [
      { key: 'productId', label: 'ID do Produto', type: 'text', group: 'Conteúdo' },
      { key: 'layout', label: 'Layout', type: 'select', options: [{ label: 'Imagem à esquerda', value: 'left-image' }, { label: 'Imagem à direita', value: 'right-image' }, { label: 'Centralizado', value: 'center' }], group: 'Layout' },
      { key: 'showGallery', label: 'Mostrar galeria', type: 'boolean', group: 'Elementos' },
      { key: 'showVariants', label: 'Mostrar variantes', type: 'boolean', group: 'Elementos' },
      { key: 'showAddToCart', label: 'Botão adicionar', type: 'boolean', group: 'Elementos' },
      { key: 'showDescription', label: 'Mostrar descrição', type: 'boolean', group: 'Elementos' },
    ],
  },

  // ─── CATEGORY / NAVIGATION BLOCKS ────────────────────────
  {
    type: 'categories-grid',
    name: 'Grade de Categorias',
    description: 'Exibe categorias em grade com imagens, nomes e links.',
    category: 'content',
    icon: 'Grid3x3',
    defaultProps: {
      title: 'Categorias',
      subtitle: '',
      columns: 4,                // 2, 3, 4, 6
      style: 'card',             // card, circle, minimal, banner
      showImage: true,
      showName: true,
      showProductCount: false,
      gap: 'normal',
    },
    variations: [
      { id: 'cards', name: 'Cards', description: 'Quadrados com imagem e nome', props: { style: 'card', columns: 4 } },
      { id: 'circles', name: 'Círculos', description: 'Imagens circulares com nome abaixo', props: { style: 'circle', columns: 6 } },
      { id: 'banners', name: 'Banners', description: 'Banners grandes uma ao lado da outra', props: { style: 'banner', columns: 2 } },
      { id: 'minimal', name: 'Minimalista', description: 'Apenas texto com hover sutil', props: { style: 'minimal', columns: 3 } },
    ],
    configSchema: [
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'subtitle', label: 'Subtítulo', type: 'text', group: 'Conteúdo' },
      { key: 'columns', label: 'Colunas', type: 'select', options: [{ label: '2', value: '2' }, { label: '3', value: '3' }, { label: '4', value: '4' }, { label: '6', value: '6' }], group: 'Layout' },
      { key: 'style', label: 'Estilo', type: 'select', options: [{ label: 'Card', value: 'card' }, { label: 'Círculo', value: 'circle' }, { label: 'Banner', value: 'banner' }, { label: 'Minimalista', value: 'minimal' }], group: 'Estilo' },
      { key: 'showImage', label: 'Mostrar imagem', type: 'boolean', group: 'Elementos' },
      { key: 'showName', label: 'Mostrar nome', type: 'boolean', group: 'Elementos' },
      { key: 'showProductCount', label: 'Mostrar contagem', type: 'boolean', group: 'Elementos' },
    ],
  },

  // ─── SOCIAL PROOF BLOCKS ─────────────────────────────────
  {
    type: 'testimonials',
    name: 'Depoimentos',
    description: 'Depoimentos de clientes com foto, nome e texto.',
    category: 'social-proof',
    icon: 'Quote',
    defaultProps: {
      title: 'O que nossos clientes dizem',
      subtitle: '',
      style: 'cards',            // cards, carousel, masonry, minimal
      items: [],                  // [{name, role, text, avatar, rating}]
      columns: 3,
      showAvatar: true,
      showRating: true,
      showRole: true,
    },
    variations: [
      { id: 'cards', name: 'Cards', description: 'Cards em grade com avatar e texto', props: { style: 'cards', columns: 3 } },
      { id: 'carousel', name: 'Carrossel', description: 'Depoimentos em carrossel', props: { style: 'carousel' } },
      { id: 'masonry', name: 'Mosaico', description: 'Layout em mosaico orgânico', props: { style: 'masonry' } },
      { id: 'minimal', name: 'Minimalista', description: 'Apenas texto e nome', props: { style: 'minimal', showAvatar: false, showRating: false } },
    ],
    configSchema: [
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'subtitle', label: 'Subtítulo', type: 'text', group: 'Conteúdo' },
      { key: 'items', label: 'Depoimentos', type: 'json', group: 'Conteúdo' },
      { key: 'style', label: 'Estilo', type: 'select', options: [{ label: 'Cards', value: 'cards' }, { label: 'Carrossel', value: 'carousel' }, { label: 'Mosaico', value: 'masonry' }, { label: 'Minimalista', value: 'minimal' }], group: 'Estilo' },
      { key: 'columns', label: 'Colunas', type: 'select', options: [{ label: '2', value: '2' }, { label: '3', value: '3' }, { label: '4', value: '4' }], group: 'Layout' },
      { key: 'showAvatar', label: 'Mostrar avatar', type: 'boolean', group: 'Elementos' },
      { key: 'showRating', label: 'Mostrar avaliação', type: 'boolean', group: 'Elementos' },
    ],
  },
  {
    type: 'reviews',
    name: 'Avaliações',
    description: 'Avaliações reais de produtos coletadas automaticamente.',
    category: 'social-proof',
    icon: 'Star',
    defaultProps: {
      title: 'Avaliações dos clientes',
      showAverage: true,
      maxReviews: 6,
      style: 'grid',             // grid, carousel, compact
      showProductName: true,
      showVerified: true,
    },
    variations: [
      { id: 'grid', name: 'Grade', description: 'Avaliações em grade', props: { style: 'grid' } },
      { id: 'carousel', name: 'Carrossel', description: 'Avaliações deslizantes', props: { style: 'carousel' } },
      { id: 'compact', name: 'Compacto', description: 'Layout compacto sem fotos', props: { style: 'compact' } },
    ],
    configSchema: [
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'maxReviews', label: 'Máximo de avaliações', type: 'number', min: 1, max: 20, group: 'Conteúdo' },
      { key: 'showAverage', label: 'Mostrar média geral', type: 'boolean', group: 'Elementos' },
      { key: 'showProductName', label: 'Nome do produto', type: 'boolean', group: 'Elementos' },
      { key: 'showVerified', label: 'Badge verificado', type: 'boolean', group: 'Elementos' },
    ],
  },
  {
    type: 'social-proof',
    name: 'Prova Social',
    description: 'Notificações de compras recentes, contagem de visitantes e selos de confiança.',
    category: 'social-proof',
    icon: 'Users',
    defaultProps: {
      mode: 'recent-orders',     // recent-orders, visitor-count, trust-badges
      title: '',
      maxItems: 5,
      position: 'bottom-left',   // bottom-left, bottom-right
      autoRotate: true,
      interval: 4000,
    },
    variations: [
      { id: 'popup', name: 'Popup', description: 'Notificação popup de compras recentes', props: { mode: 'recent-orders', position: 'bottom-left' } },
      { id: 'counter', name: 'Contador', description: 'Pessoas vendo este produto', props: { mode: 'visitor-count' } },
      { id: 'badges', name: 'Selos', description: 'Selos de segurança e confiança', props: { mode: 'trust-badges' } },
    ],
    configSchema: [
      { key: 'mode', label: 'Modo', type: 'select', options: [{ label: 'Compras recentes', value: 'recent-orders' }, { label: 'Contagem visitantes', value: 'visitor-count' }, { label: 'Selos de confiança', value: 'trust-badges' }], group: 'Conteúdo' },
      { key: 'position', label: 'Posição', type: 'select', options: [{ label: 'Inferior esquerdo', value: 'bottom-left' }, { label: 'Inferior direito', value: 'bottom-right' }], group: 'Layout' },
      { key: 'autoRotate', label: 'Auto-rotação', type: 'boolean', group: 'Comportamento' },
    ],
  },

  // ─── CONTENT BLOCKS ──────────────────────────────────────
  {
    type: 'rich-text',
    name: 'Texto Rico',
    description: 'Bloco de texto com formatação, ideal para descrições, políticas e conteúdo customizado.',
    category: 'content',
    icon: 'Type',
    defaultProps: {
      content: '<p>Adicione seu conteúdo aqui.</p>',
      textAlign: 'left',
      maxWidth: '800px',         // 600px, 800px, 1000px, full
      fontSize: 'inherit',
      padding: 'normal',         // none, compact, normal, spacious
    },
    variations: [
      { id: 'simple', name: 'Simples', description: 'Texto simples centralizado', props: { textAlign: 'center', maxWidth: '800px' } },
      { id: 'full-width', name: 'Largura total', description: 'Ocupa toda a largura', props: { maxWidth: 'full' } },
      { id: 'about', name: 'Sobre', description: 'Layout sobre a loja com imagem', props: { image: '', imagePosition: 'right' } },
    ],
    configSchema: [
      { key: 'content', label: 'Conteúdo HTML', type: 'textarea', group: 'Conteúdo' },
      { key: 'textAlign', label: 'Alinhamento', type: 'select', options: [{ label: 'Esquerda', value: 'left' }, { label: 'Centro', value: 'center' }, { label: 'Direita', value: 'right' }], group: 'Layout' },
      { key: 'maxWidth', label: 'Largura máxima', type: 'select', options: [{ label: '600px', value: '600px' }, { label: '800px', value: '800px' }, { label: '1000px', value: '1000px' }, { label: 'Total', value: 'full' }], group: 'Layout' },
      { key: 'padding', label: 'Espaçamento interno', type: 'select', options: [{ label: 'Nenhum', value: 'none' }, { label: 'Compacto', value: 'compact' }, { label: 'Normal', value: 'normal' }, { label: 'Espaçoso', value: 'spacious' }], group: 'Layout' },
    ],
  },
  {
    type: 'image-gallery',
    name: 'Galeria de Imagens',
    description: 'Grade de imagens com legendas opcionais e links.',
    category: 'content',
    icon: 'Images',
    defaultProps: {
      images: [],                  // [{url, alt, link, caption}]
      columns: 3,
      gap: 'normal',
      style: 'grid',             // grid, masonry, carousel, collage
      aspectRatio: '1/1',
      showCaption: false,
      lightbox: true,
    },
    variations: [
      { id: 'grid', name: 'Grade', description: 'Imagens em grade regular', props: { style: 'grid' } },
      { id: 'masonry', name: 'Mosaico', description: 'Layout tipo Pinterest', props: { style: 'masonry', aspectRatio: 'auto' } },
      { id: 'carousel', name: 'Carrossel', description: 'Imagens deslizantes', props: { style: 'carousel' } },
      { id: 'collage', name: 'Colagem', description: 'Layout orgânico assimétrico', props: { style: 'collage' } },
    ],
    configSchema: [
      { key: 'images', label: 'Imagens', type: 'json', group: 'Conteúdo' },
      { key: 'columns', label: 'Colunas', type: 'select', options: [{ label: '2', value: '2' }, { label: '3', value: '3' }, { label: '4', value: '4' }, { label: '5', value: '5' }], group: 'Layout' },
      { key: 'style', label: 'Estilo', type: 'select', options: [{ label: 'Grade', value: 'grid' }, { label: 'Mosaico', value: 'masonry' }, { label: 'Carrossel', value: 'carousel' }, { label: 'Colagem', value: 'collage' }], group: 'Estilo' },
      { key: 'aspectRatio', label: 'Proporção', type: 'select', options: [{ label: '1:1', value: '1/1' }, { label: '4:3', value: '4/3' }, { label: '16:9', value: '16/9' }, { label: 'Auto', value: 'auto' }], group: 'Estilo' },
      { key: 'showCaption', label: 'Mostrar legenda', type: 'boolean', group: 'Elementos' },
      { key: 'lightbox', label: 'Lightbox ao clicar', type: 'boolean', group: 'Comportamento' },
    ],
  },
  {
    type: 'video-embed',
    name: 'Vídeo',
    description: 'Incorporação de vídeo do YouTube, Vimeo ou URL direta.',
    category: 'content',
    icon: 'Play',
    defaultProps: {
      url: '',
      title: '',
      aspectRatio: '16/9',       // 16/9, 4/3, 1/1
      autoplay: false,
      muted: false,
      maxWidth: '1000px',
    },
    variations: [
      { id: 'standard', name: 'Padrão', description: 'Vídeo com proporção 16:9', props: { aspectRatio: '16/9' } },
      { id: 'square', name: 'Quadrado', description: 'Vídeo em formato quadrado', props: { aspectRatio: '1/1' } },
      { id: 'background', name: 'Background', description: 'Vídeo como fundo com autoplay mudo', props: { autoplay: true, muted: true } },
    ],
    configSchema: [
      { key: 'url', label: 'URL do vídeo', type: 'text', group: 'Mídia' },
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'aspectRatio', label: 'Proporção', type: 'select', options: [{ label: '16:9', value: '16/9' }, { label: '4:3', value: '4/3' }, { label: '1:1', value: '1/1' }], group: 'Layout' },
      { key: 'autoplay', label: 'Autoplay', type: 'boolean', group: 'Comportamento' },
      { key: 'muted', label: 'Sem som', type: 'boolean', group: 'Comportamento' },
    ],
  },
  {
    type: 'faq',
    name: 'Perguntas Frequentes',
    description: 'Seção de FAQ com perguntas expansíveis (accordion).',
    category: 'content',
    icon: 'HelpCircle',
    defaultProps: {
      title: 'Perguntas Frequentes',
      subtitle: '',
      items: [],                  // [{question, answer}]
      style: 'accordion',        // accordion, grid, tabs
      allowMultiple: false,
    },
    variations: [
      { id: 'accordion', name: 'Accordion', description: 'Perguntas expansíveis verticais', props: { style: 'accordion' } },
      { id: 'grid', name: 'Grade', description: 'FAQ em grade com ícones', props: { style: 'grid', columns: 2 } },
    ],
    configSchema: [
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'subtitle', label: 'Subtítulo', type: 'text', group: 'Conteúdo' },
      { key: 'items', label: 'Perguntas', type: 'json', group: 'Conteúdo' },
      { key: 'allowMultiple', label: 'Permitir várias abertas', type: 'boolean', group: 'Comportamento' },
    ],
  },
  {
    type: 'cta',
    name: 'Call-to-Action',
    description: 'Seção com chamada para ação — título, texto e botão.',
    category: 'content',
    icon: 'MousePointerClick',
    defaultProps: {
      title: 'Pronto para começar?',
      subtitle: 'Aproveite nossas ofertas exclusivas',
      ctaText: 'Comprar agora',
      ctaLink: '',
      style: 'centered',        // centered, split, banner, minimal
      bgColor: '',
      textColor: '',
      bgImage: '',
    },
    variations: [
      { id: 'centered', name: 'Centralizado', description: 'Texto e botão centralizados', props: { style: 'centered' } },
      { id: 'split', name: 'Dividido', description: 'Texto de um lado, imagem do outro', props: { style: 'split', bgImage: '' } },
      { id: 'banner', name: 'Banner CTA', description: 'Fundo com imagem e overlay', props: { style: 'banner', bgImage: '' } },
      { id: 'minimal', name: 'Minimalista', description: 'Apenas texto e botão', props: { style: 'minimal' } },
    ],
    configSchema: [
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'subtitle', label: 'Subtítulo', type: 'textarea', group: 'Conteúdo' },
      { key: 'ctaText', label: 'Texto do botão', type: 'text', group: 'Conteúdo' },
      { key: 'ctaLink', label: 'Link do botão', type: 'text', group: 'Conteúdo' },
      { key: 'bgImage', label: 'Imagem de fundo', type: 'image', group: 'Estilo' },
      { key: 'bgColor', label: 'Cor de fundo', type: 'color', group: 'Estilo' },
      { key: 'textColor', label: 'Cor do texto', type: 'color', group: 'Estilo' },
    ],
  },

  // ─── LAYOUT BLOCKS ───────────────────────────────────────
  {
    type: 'spacer',
    name: 'Espaçador',
    description: 'Espaçamento vertical entre blocos.',
    category: 'layout',
    icon: 'Minus',
    defaultProps: {
      height: '40px',            // 20px, 40px, 60px, 80px, 120px, custom
      showDivider: false,
      dividerStyle: 'solid',    // solid, dashed, dotted
      dividerColor: '#E5E7EB',
    },
    variations: [
      { id: 'small', name: 'Pequeno', description: '20px de espaço', props: { height: '20px' } },
      { id: 'medium', name: 'Médio', description: '40px de espaço', props: { height: '40px' } },
      { id: 'large', name: 'Grande', description: '80px de espaço', props: { height: '80px' } },
      { id: 'divider', name: 'Divisor', description: 'Linha divisória', props: { height: '40px', showDivider: true } },
    ],
    configSchema: [
      { key: 'height', label: 'Altura', type: 'select', options: [{ label: '20px', value: '20px' }, { label: '40px', value: '40px' }, { label: '60px', value: '60px' }, { label: '80px', value: '80px' }, { label: '120px', value: '120px' }], group: 'Layout' },
      { key: 'showDivider', label: 'Mostrar divisor', type: 'boolean', group: 'Estilo' },
      { key: 'dividerStyle', label: 'Estilo do divisor', type: 'select', options: [{ label: 'Sólido', value: 'solid' }, { label: 'Tracejado', value: 'dashed' }, { label: 'Pontilhado', value: 'dotted' }], group: 'Estilo' },
      { key: 'dividerColor', label: 'Cor do divisor', type: 'color', group: 'Estilo' },
    ],
  },
  {
    type: 'columns',
    name: 'Colunas',
    description: 'Layout de colunas para organizar blocos lado a lado.',
    category: 'layout',
    icon: 'Columns',
    defaultProps: {
      columns: 2,                // 2, 3, 4
      ratio: 'equal',           // equal, 1-2, 2-1, 1-3, 3-1
      gap: 'normal',
      stackOnMobile: true,
    },
    variations: [
      { id: 'equal-2', name: '2 Colunas Iguais', description: 'Duas colunas de mesma largura', props: { columns: 2, ratio: 'equal' } },
      { id: 'equal-3', name: '3 Colunas Iguais', description: 'Três colunas de mesma largura', props: { columns: 3, ratio: 'equal' } },
      { id: 'sidebar', name: 'Sidebar', description: '1/3 + 2/3 (sidebar + conteúdo)', props: { columns: 2, ratio: '1-2' } },
      { id: 'sidebar-reverse', name: 'Sidebar Invertido', description: '2/3 + 1/3 (conteúdo + sidebar)', props: { columns: 2, ratio: '2-1' } },
    ],
    configSchema: [
      { key: 'columns', label: 'Número de colunas', type: 'select', options: [{ label: '2', value: '2' }, { label: '3', value: '3' }, { label: '4', value: '4' }], group: 'Layout' },
      { key: 'ratio', label: 'Proporção', type: 'select', options: [{ label: 'Iguais', value: 'equal' }, { label: '1:2', value: '1-2' }, { label: '2:1', value: '2-1' }, { label: '1:3', value: '1-3' }, { label: '3:1', value: '3-1' }], group: 'Layout' },
      { key: 'gap', label: 'Espaçamento', type: 'select', options: [{ label: 'Compacto', value: 'compact' }, { label: 'Normal', value: 'normal' }, { label: 'Espaçoso', value: 'spacious' }], group: 'Layout' },
      { key: 'stackOnMobile', label: 'Empilhar no mobile', type: 'boolean', group: 'Responsivo' },
    ],
  },
  {
    type: 'tabs',
    name: 'Abas',
    description: 'Organize conteúdo em abas para navegação por tópicos.',
    category: 'layout',
    icon: 'LayoutList',
    defaultProps: {
      tabs: [],                   // [{title, content}]
      style: 'tabs',             // tabs, pills, underline
      defaultTab: 0,
    },
    variations: [
      { id: 'tabs', name: 'Abas Clássicas', description: 'Abas tradicionais no topo', props: { style: 'tabs' } },
      { id: 'pills', name: 'Pílulas', description: 'Botões arredondados como abas', props: { style: 'pills' } },
      { id: 'underline', name: 'Sublinhado', description: 'Abas com sublinhado', props: { style: 'underline' } },
    ],
    configSchema: [
      { key: 'tabs', label: 'Abas', type: 'json', group: 'Conteúdo' },
      { key: 'style', label: 'Estilo', type: 'select', options: [{ label: 'Clássico', value: 'tabs' }, { label: 'Pílulas', value: 'pills' }, { label: 'Sublinhado', value: 'underline' }], group: 'Estilo' },
      { key: 'defaultTab', label: 'Aba padrão', type: 'number', min: 0, group: 'Comportamento' },
    ],
  },

  // ─── FOOTER BLOCKS ───────────────────────────────────────
  {
    type: 'footer',
    name: 'Rodapé',
    description: 'Rodapé da loja com links, informações de contato e redes sociais.',
    category: 'footer',
    icon: 'PanelBottom',
    defaultProps: {
      style: 'standard',        // standard, minimal, expanded, newsletter
      columns: 4,
      showAbout: true,
      showLinks: true,
      showContact: true,
      showSocial: true,
      showNewsletter: false,
      showPayment: true,
      aboutText: '',
      linkGroups: [],           // [{title, links: [{label, href}]}]
      paymentMethods: ['credit_card', 'pix', 'boleto'],
      copyright: '',
    },
    variations: [
      { id: 'standard', name: 'Padrão', description: '4 colunas com links e contato', props: { style: 'standard', columns: 4 } },
      { id: 'minimal', name: 'Minimalista', description: 'Apenas informações essenciais', props: { style: 'minimal', columns: 2, showLinks: false, showPayment: false } },
      { id: 'expanded', name: 'Expandido', description: 'Rodapé grande com newsletter', props: { style: 'expanded', showNewsletter: true, columns: 4 } },
      { id: 'newsletter', name: 'Newsletter', description: 'Foco na captura de email', props: { style: 'newsletter', showNewsletter: true, showLinks: false } },
    ],
    configSchema: [
      { key: 'style', label: 'Estilo', type: 'select', options: [{ label: 'Padrão', value: 'standard' }, { label: 'Minimalista', value: 'minimal' }, { label: 'Expandido', value: 'expanded' }, { label: 'Newsletter', value: 'newsletter' }], group: 'Layout' },
      { key: 'columns', label: 'Colunas', type: 'select', options: [{ label: '2', value: '2' }, { label: '3', value: '3' }, { label: '4', value: '4' }], group: 'Layout' },
      { key: 'showAbout', label: 'Sobre a loja', type: 'boolean', group: 'Seções' },
      { key: 'showLinks', label: 'Links úteis', type: 'boolean', group: 'Seções' },
      { key: 'showContact', label: 'Contato', type: 'boolean', group: 'Seções' },
      { key: 'showSocial', label: 'Redes sociais', type: 'boolean', group: 'Seções' },
      { key: 'showNewsletter', label: 'Newsletter', type: 'boolean', group: 'Seções' },
      { key: 'showPayment', label: 'Métodos de pagamento', type: 'boolean', group: 'Seções' },
      { key: 'aboutText', label: 'Texto sobre', type: 'textarea', group: 'Conteúdo' },
      { key: 'linkGroups', label: 'Grupos de links', type: 'json', group: 'Conteúdo' },
      { key: 'copyright', label: 'Copyright', type: 'text', group: 'Conteúdo' },
    ],
  },

  // ─── CUSTOM / ADVANCED BLOCKS ─────────────────────────────
  {
    type: 'custom-html',
    name: 'HTML Customizado',
    description: 'Bloco com HTML/CSS/JS customizado para total liberdade.',
    category: 'custom',
    icon: 'Code',
    defaultProps: {
      html: '',
      css: '',
      js: '',
      padding: 'normal',
      maxWidth: 'full',
    },
    variations: [
      { id: 'html', name: 'HTML Livre', description: 'Qualquer HTML customizado', props: {} },
      { id: 'iframe', name: 'Iframe', description: 'Incorporar página externa', props: { iframeUrl: '', iframeHeight: '400px' } },
    ],
    configSchema: [
      { key: 'html', label: 'HTML', type: 'textarea', group: 'Código' },
      { key: 'css', label: 'CSS', type: 'textarea', group: 'Código' },
      { key: 'js', label: 'JavaScript', type: 'textarea', group: 'Código' },
      { key: 'padding', label: 'Espaçamento', type: 'select', options: [{ label: 'Nenhum', value: 'none' }, { label: 'Normal', value: 'normal' }, { label: 'Espaçoso', value: 'spacious' }], group: 'Layout' },
      { key: 'maxWidth', label: 'Largura máxima', type: 'select', options: [{ label: 'Total', value: 'full' }, { label: '800px', value: '800px' }, { label: '1000px', value: '1000px' }], group: 'Layout' },
    ],
  },
  {
    type: 'instagram-feed',
    name: 'Feed do Instagram',
    description: 'Exibe as últimas postagens do Instagram da loja.',
    category: 'content',
    icon: 'Instagram',
    defaultProps: {
      title: 'Siga-nos no Instagram',
      username: '',
      postsCount: 6,
      columns: 3,
      style: 'grid',             // grid, carousel, slider
      showCaptions: false,
      linkToProfile: true,
    },
    variations: [
      { id: 'grid', name: 'Grade', description: 'Postagens em grade', props: { style: 'grid' } },
      { id: 'carousel', name: 'Carrossel', description: 'Postagens deslizantes', props: { style: 'carousel' } },
      { id: 'slider', name: 'Slider', description: 'Slider contínuo', props: { style: 'slider' } },
    ],
    configSchema: [
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'username', label: 'Usuário do Instagram', type: 'text', group: 'Conteúdo' },
      { key: 'postsCount', label: 'Número de posts', type: 'number', min: 1, max: 12, group: 'Conteúdo' },
      { key: 'columns', label: 'Colunas', type: 'select', options: [{ label: '3', value: '3' }, { label: '4', value: '4' }, { label: '6', value: '6' }], group: 'Layout' },
      { key: 'showCaptions', label: 'Mostrar legendas', type: 'boolean', group: 'Elementos' },
    ],
  },

  // ─── NEWSLETTER BLOCK ──────────────────────────────────────────────
  {
    type: 'newsletter',
    name: 'Newsletter',
    description: 'Formulário de captura de email com título, descrição e campo de inscrição.',
    category: 'content',
    icon: 'FileText',
    defaultProps: {
      title: 'Receba nossas novidades',
      subtitle: 'Cadastre-se e ganhe 10% de desconto na primeira compra',
      placeholder: 'Seu melhor email',
      buttonText: 'Inscrever-se',
      style: 'centered',        // centered, split, banner, inline, popup
      bgColor: '',
      textColor: '',
      bgImage: '',
      showIcon: true,
      showDisclaimer: true,
      disclaimer: 'Prometemos não enviar spam.',
    },
    variations: [
      { id: 'centered', name: 'Centralizado', description: 'Título e campo centralizados', props: { style: 'centered' } },
      { id: 'split', name: 'Dividido', description: 'Texto à esquerda, formulário à direita', props: { style: 'split' } },
      { id: 'banner', name: 'Banner', description: 'Com imagem de fundo e overlay', props: { style: 'banner', bgImage: '' } },
      { id: 'inline', name: 'Inline', description: 'Tudo em uma linha horizontal', props: { style: 'inline' } },
      { id: 'compact', name: 'Compacto', description: 'Minimalista com campo e botão', props: { style: 'compact', subtitle: '', showIcon: false } },
    ],
    configSchema: [
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'subtitle', label: 'Subtítulo', type: 'textarea', group: 'Conteúdo' },
      { key: 'placeholder', label: 'Placeholder do email', type: 'text', group: 'Conteúdo' },
      { key: 'buttonText', label: 'Texto do botão', type: 'text', group: 'Conteúdo' },
      { key: 'disclaimer', label: 'Disclaimer', type: 'text', group: 'Conteúdo' },
      { key: 'bgImage', label: 'Imagem de fundo', type: 'image', group: 'Estilo' },
      { key: 'bgColor', label: 'Cor de fundo', type: 'color', group: 'Estilo' },
      { key: 'textColor', label: 'Cor do texto', type: 'color', group: 'Estilo' },
      { key: 'showIcon', label: 'Mostrar ícone', type: 'boolean', group: 'Elementos' },
      { key: 'showDisclaimer', label: 'Mostrar disclaimer', type: 'boolean', group: 'Elementos' },
    ],
  },

  // ─── COUNTDOWN BLOCK ──────────────────────────────────────────────
  {
    type: 'countdown',
    name: 'Contagem Regressiva',
    description: 'Timer de contagem regressiva para eventos, promoções e lançamentos.',
    category: 'content',
    icon: 'Sparkles',
    defaultProps: {
      targetDate: '2025-12-31T23:59:59',
      title: 'Oferta por tempo limitado',
      subtitle: 'Não perca esta oportunidade!',
      style: 'standard',         // standard, minimal, circular, cards
      showDays: true,
      showHours: true,
      showMinutes: true,
      showSeconds: true,
      showLabels: true,
      expiredMessage: 'Promoção encerrada!',
      bgColor: '',
      textColor: '',
    },
    variations: [
      { id: 'standard', name: 'Padrão', description: 'Números grandes com rótulos', props: { style: 'standard' } },
      { id: 'minimal', name: 'Minimalista', description: 'Apenas os números', props: { style: 'minimal', showLabels: false } },
      { id: 'circular', name: 'Circular', description: 'Anéis circulares ao redor dos números', props: { style: 'circular' } },
      { id: 'cards', name: 'Cards', description: 'Cada unidade em um card separado', props: { style: 'cards' } },
    ],
    configSchema: [
      { key: 'targetDate', label: 'Data alvo', type: 'text', group: 'Conteúdo' },
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'subtitle', label: 'Subtítulo', type: 'text', group: 'Conteúdo' },
      { key: 'expiredMessage', label: 'Mensagem expirado', type: 'text', group: 'Conteúdo' },
      { key: 'showDays', label: 'Mostrar dias', type: 'boolean', group: 'Elementos' },
      { key: 'showHours', label: 'Mostrar horas', type: 'boolean', group: 'Elementos' },
      { key: 'showMinutes', label: 'Mostrar minutos', type: 'boolean', group: 'Elementos' },
      { key: 'showSeconds', label: 'Mostrar segundos', type: 'boolean', group: 'Elementos' },
      { key: 'showLabels', label: 'Mostrar rótulos', type: 'boolean', group: 'Elementos' },
      { key: 'bgColor', label: 'Cor de fundo', type: 'color', group: 'Estilo' },
      { key: 'textColor', label: 'Cor do texto', type: 'color', group: 'Estilo' },
    ],
  },

  // ─── BRANDS / LOGOS CAROUSEL ──────────────────────────────────────────
  {
    type: 'brands-carousel',
    name: 'Marcas / Logos',
    description: 'Carrossel ou grade de logos de marcas, parceiros ou selos.',
    category: 'content',
    icon: 'LayoutGrid',
    defaultProps: {
      title: 'Nossas Marcas',
      subtitle: '',
      logos: [],                  // [{image, alt, link}]
      columns: 6,
      style: 'grid',             // grid, carousel, ticker
      grayscale: true,
      showTitle: true,
      gap: 'normal',
    },
    variations: [
      { id: 'grid', name: 'Grade', description: 'Logos em grade estática', props: { style: 'grid' } },
      { id: 'carousel', name: 'Carrossel', description: 'Logos deslizantes', props: { style: 'carousel' } },
      { id: 'ticker', name: 'Ticker', description: 'Scroll contínuo infinito', props: { style: 'ticker', grayscale: true } },
    ],
    configSchema: [
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'subtitle', label: 'Subtítulo', type: 'text', group: 'Conteúdo' },
      { key: 'logos', label: 'Logos', type: 'json', group: 'Conteúdo' },
      { key: 'columns', label: 'Colunas', type: 'select', options: [{ label: '4', value: '4' }, { label: '5', value: '5' }, { label: '6', value: '6' }, { label: '8', value: '8' }], group: 'Layout' },
      { key: 'grayscale', label: 'Escala de cinza', type: 'boolean', group: 'Estilo' },
    ],
  },

  // ─── MAP / LOCATION ──────────────────────────────────────────────────
  {
    type: 'map',
    name: 'Mapa / Localização',
    description: 'Mapa com localização da loja, endereço e informações de contato.',
    category: 'content',
    icon: 'MapPin',
    defaultProps: {
      title: 'Nossa Localização',
      address: '',
      phone: '',
      email: '',
      hours: '',
      embedUrl: '',              // Google Maps embed URL
      showMap: true,
      showContact: true,
      layout: 'full',            // full, split, compact
      mapHeight: '400px',
    },
    variations: [
      { id: 'full', name: 'Mapa Completo', description: 'Mapa largo com informações abaixo', props: { layout: 'full' } },
      { id: 'split', name: 'Dividido', description: 'Mapa de um lado, informações do outro', props: { layout: 'split' } },
      { id: 'compact', name: 'Compacto', description: 'Apenas mapa com overlay de endereço', props: { layout: 'compact' } },
    ],
    configSchema: [
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'address', label: 'Endereço', type: 'textarea', group: 'Conteúdo' },
      { key: 'phone', label: 'Telefone', type: 'text', group: 'Conteúdo' },
      { key: 'email', label: 'Email', type: 'text', group: 'Conteúdo' },
      { key: 'hours', label: 'Horário', type: 'text', group: 'Conteúdo' },
      { key: 'embedUrl', label: 'URL do Google Maps', type: 'text', group: 'Mídia' },
      { key: 'mapHeight', label: 'Altura do mapa', type: 'select', options: [{ label: '300px', value: '300px' }, { label: '400px', value: '400px' }, { label: '500px', value: '500px' }], group: 'Layout' },
      { key: 'showMap', label: 'Mostrar mapa', type: 'boolean', group: 'Elementos' },
      { key: 'showContact', label: 'Mostrar contato', type: 'boolean', group: 'Elementos' },
    ],
  },

  // ─── PRICING TABLE ──────────────────────────────────────────────────
  {
    type: 'pricing',
    name: 'Tabela de Preços',
    description: 'Tabela de planos/preços com destaque para o plano recomendado.',
    category: 'content',
    icon: 'FileText',
    defaultProps: {
      title: 'Nossos Planos',
      subtitle: 'Escolha o plano ideal para você',
      plans: [],                  // [{name, price, period, features, ctaText, ctaLink, highlighted}]
      columns: 3,
      style: 'cards',            // cards, table, minimal
      showHighlight: true,
      highlightLabel: 'Mais Popular',
      showFeatureIcons: true,
    },
    variations: [
      { id: 'cards', name: 'Cards', description: 'Planos em cards verticais', props: { style: 'cards' } },
      { id: 'table', name: 'Tabela', description: 'Tabela comparativa', props: { style: 'table' } },
      { id: 'minimal', name: 'Minimalista', description: 'Planos simplificados', props: { style: 'minimal' } },
    ],
    configSchema: [
      { key: 'title', label: 'Título', type: 'text', group: 'Conteúdo' },
      { key: 'subtitle', label: 'Subtítulo', type: 'text', group: 'Conteúdo' },
      { key: 'plans', label: 'Planos', type: 'json', group: 'Conteúdo' },
      { key: 'columns', label: 'Colunas', type: 'select', options: [{ label: '2', value: '2' }, { label: '3', value: '3' }, { label: '4', value: '4' }], group: 'Layout' },
      { key: 'showHighlight', label: 'Destacar plano', type: 'boolean', group: 'Elementos' },
      { key: 'highlightLabel', label: 'Rótulo do destaque', type: 'text', group: 'Elementos' },
    ],
  },
]

// ─── HELPERS ──────────────────────────────────────────────────────────

export function getBlockDefinitionByType(type: string): BlockDefinitionData | undefined {
  return SYSTEM_BLOCK_DEFINITIONS.find(b => b.type === type)
}

export function getAllBlockDefinitions(): BlockDefinitionData[] {
  return SYSTEM_BLOCK_DEFINITIONS
}

export function getBlockDefinitionsByCategory(category: string): BlockDefinitionData[] {
  return SYSTEM_BLOCK_DEFINITIONS.filter(b => b.category === category)
}

/**
 * Merge props: block defaults ← variation props ← section custom props
 * Later values override earlier ones, but undefined values don't overwrite.
 */
export function mergeBlockProps(
  blockDefaults: Record<string, any>,
  variationProps: Record<string, any> | undefined,
  sectionProps: Record<string, any>
): Record<string, any> {
  const merged = { ...blockDefaults }

  if (variationProps) {
    for (const [key, value] of Object.entries(variationProps)) {
      if (value !== undefined) merged[key] = value
    }
  }

  for (const [key, value] of Object.entries(sectionProps)) {
    if (value !== undefined) merged[key] = value
  }

  return merged
}

// ─── PAGE TEMPLATES ───────────────────────────────────────────────────

export interface PageTemplateData {
  name: string
  slug: string
  description: string
  thumbnail?: string
  category: string
  sections: Array<{
    blockType: string
    variation?: string
    props?: Record<string, any>
    position: number
    page: string
    isActive?: boolean
  }>
}

export const SYSTEM_PAGE_TEMPLATES: PageTemplateData[] = [
  {
    name: 'Loja Padrão',
    slug: 'default-store',
    description: 'Layout completo para e-commerce com hero banner, categorias, produtos em destaque e depoimentos.',
    category: 'ecommerce',
    sections: [
      { blockType: 'announcement-bar', variation: 'simple', props: { text: 'Frete grátis para todo Brasil!' }, position: 0, page: 'home' },
      { blockType: 'header', variation: 'standard', props: {}, position: 1, page: 'home' },
      { blockType: 'hero-banner', variation: 'classic', props: { height: '400px' }, position: 2, page: 'home' },
      { blockType: 'categories-grid', variation: 'cards', props: { columns: 4 }, position: 3, page: 'home' },
      { blockType: 'products-grid', variation: 'featured', props: {}, position: 4, page: 'home' },
      { blockType: 'banner-strip', variation: 'dual', props: {}, position: 5, page: 'home' },
      { blockType: 'products-grid', variation: 'new-arrivals', props: {}, position: 6, page: 'home' },
      { blockType: 'testimonials', variation: 'cards', props: {}, position: 7, page: 'home' },
      { blockType: 'footer', variation: 'standard', props: {}, position: 8, page: 'home' },
    ],
  },
  {
    name: 'Landing Page de Venda',
    slug: 'landing-sales',
    description: 'Página focada em conversão com CTA forte, benefícios e prova social.',
    category: 'landing',
    sections: [
      { blockType: 'announcement-bar', variation: 'countdown', props: {}, position: 0, page: 'home' },
      { blockType: 'header', variation: 'minimal', props: {}, position: 1, page: 'home' },
      { blockType: 'hero-banner', variation: 'fullscreen', props: { ctaStyle: 'primary' }, position: 2, page: 'home' },
      { blockType: 'rich-text', variation: 'simple', props: { title: 'Por que escolher nosso produto?' }, position: 3, page: 'home' },
      { blockType: 'products-grid', variation: 'featured', props: { columns: 3 }, position: 4, page: 'home' },
      { blockType: 'testimonials', variation: 'carousel', props: {}, position: 5, page: 'home' },
      { blockType: 'faq', variation: 'accordion', props: {}, position: 6, page: 'home' },
      { blockType: 'cta', variation: 'banner', props: {}, position: 7, page: 'home' },
      { blockType: 'footer', variation: 'minimal', props: {}, position: 8, page: 'home' },
    ],
  },
  {
    name: 'Catálogo Compacto',
    slug: 'compact-catalog',
    description: 'Foco total nos produtos com layout compacto e muitos filtros.',
    category: 'ecommerce',
    sections: [
      { blockType: 'header', variation: 'standard', props: {}, position: 0, page: 'home' },
      { blockType: 'hero-banner', variation: 'minimal', props: { height: '250px' }, position: 1, page: 'home' },
      { blockType: 'categories-grid', variation: 'circles', props: { columns: 6 }, position: 2, page: 'home' },
      { blockType: 'products-grid', variation: 'compact', props: {}, position: 3, page: 'home' },
      { blockType: 'footer', variation: 'standard', props: {}, position: 4, page: 'home' },
    ],
  },
  {
    name: 'Loja Premium',
    slug: 'premium-store',
    description: 'Layout sofisticado com espaçamento generoso, foco em experiência visual.',
    category: 'ecommerce',
    sections: [
      { blockType: 'header', variation: 'centered', props: {}, position: 0, page: 'home' },
      { blockType: 'hero-banner', variation: 'fullscreen', props: { parallax: true }, position: 1, page: 'home' },
      { blockType: 'spacer', variation: 'large', props: {}, position: 2, page: 'home' },
      { blockType: 'categories-grid', variation: 'banners', props: {}, position: 3, page: 'home' },
      { blockType: 'spacer', variation: 'medium', props: {}, position: 4, page: 'home' },
      { blockType: 'products-grid', variation: 'large', props: {}, position: 5, page: 'home' },
      { blockType: 'spacer', variation: 'medium', props: {}, position: 6, page: 'home' },
      { blockType: 'image-gallery', variation: 'masonry', props: {}, position: 7, page: 'home' },
      { blockType: 'spacer', variation: 'medium', props: {}, position: 8, page: 'home' },
      { blockType: 'testimonials', variation: 'minimal', props: {}, position: 9, page: 'home' },
      { blockType: 'footer', variation: 'expanded', props: {}, position: 10, page: 'home' },
    ],
  },
  {
    name: 'Página em Branco',
    slug: 'blank-page',
    description: 'Comece do zero — apenas header e footer. Monte sua página como quiser!',
    category: 'custom',
    sections: [
      { blockType: 'header', variation: 'standard', props: {}, position: 0, page: 'home' },
      { blockType: 'spacer', variation: 'large', props: {}, position: 1, page: 'home' },
      { blockType: 'footer', variation: 'minimal', props: {}, position: 2, page: 'home' },
    ],
  },
]
