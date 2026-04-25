# Deploy no Cloudflare Pages — Vitrine Astro

## Pré-requisitos

1. Conta no Cloudflare (https://dash.cloudflare.com)
2. Código do projeto no GitHub/GitLab (ou upload direto)

---

## Passo a Passo

### 1. Subir o código para o GitHub

```bash
cd fend-astro
git init
git add .
git commit -m "vitrine astro"
git remote add origin https://github.com/SEU-USUARIO/fend-astro.git
git push -u origin main
```

### 2. Criar projeto no Cloudflare Pages

1. Acesse **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages**
2. Conecte seu repositório GitHub
3. Selecione o repositório `fend-astro`

### 3. Configurar Build

| Campo            | Valor                |
|------------------|----------------------|
| Framework        | Astro                |
| Build command    | `npm run build`      |
| Build output     | `dist`               |
| Node.js version  | `20` (ou superior)   |

### 4. Variáveis de Ambiente (se necessário)

Em **Settings → Environment variables**, adicione:

| Variável              | Valor                                                    |
|-----------------------|----------------------------------------------------------|
| `PUBLIC_API_URL`      | `https://bkendvitrine.gustavonv.workers.dev`             |

> A URL do backend já está hardcoded em `src/lib/backend.ts`. Só configure essa variável se quiser torná-la dinâmica.

### 5. Deploy

Clique em **Save and Deploy**. O Cloudflare vai buildar e publicar automaticamente.

### 6. Rotas SPA (importante!)

O Astro gera um site estático. Para que as rotas como `/{storeId}/checkout` funcionem, adicione um `_redirects` na pasta `public/`:

```
/*  /index.html  200
```

> Este arquivo já deve existir no projeto. Se não existir, crie `public/_redirects` com o conteúdo acima.

---

## Deploy manual (sem GitHub)

Se preferir upload direto:

```bash
cd fend-astro
npm install
npm run build
```

Depois no Cloudflare Pages → **Create** → **Direct Upload** → faça upload da pasta `dist/`.

---

## Domínio personalizado

Em **Custom domains** no painel do Cloudflare Pages, adicione seu domínio. O Cloudflare configura o DNS automaticamente.

---

## Estrutura do projeto

```
fend-astro/
├── public/              # Arquivos estáticos (favicon, _redirects)
├── src/
│   ├── components/      # Componentes React (Header, ProductCard, etc.)
│   ├── layouts/         # Layout Astro
│   ├── lib/             # backend.ts (API), stores (Zustand)
│   ├── pages/           # Páginas Astro (index.astro)
│   └── styles/          # app.css (Tailwind v4)
├── astro.config.mjs     # Config do Astro
├── package.json
└── tsconfig.json
```

## Notas

- Backend: Cloudflare Worker em `https://bkendvitrine.gustavonv.workers.dev/`
- Store ID de exemplo: `cmnvy4hdi0007td0si0h2vc6u`
- O app usa Zustand para estado (carrinho, favoritos, UI)
- Tailwind CSS v4 via `@tailwindcss/vite`
- React islands com `client:load` no Astro
