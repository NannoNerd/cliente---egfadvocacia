# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## Administração de notícias

O cadeado do menu abre a rota `/admin`. Configure `EGF_NEWS_ADMIN_EMAIL` nas configurações privadas do servidor com o e-mail da pessoa responsável pela administração. Na Lovable, adicione esse valor em **More → Secrets → Add secret**. Use o endereço autorizado para solicitar um link de acesso no painel.

O Auth da Lovable Cloud deve ter o login por e-mail ativo e permitir o retorno a `/admin` no domínio publicado. A primeira solicitação a partir do e-mail autorizado pode criar a conta. O servidor confirma o e-mail antes de listar, alterar ou excluir qualquer registro. A tabela existente `news` recebe as notícias, e o Storage guarda as capas enviadas pelo painel.

No desenvolvimento local, informe o e-mail em `.env.local` e use as variáveis do seu backend de teste. Os valores de acesso ao servidor ficam nas configurações privadas. Os dados originais do projeto são documentados em [db/README.md](db/README.md).
