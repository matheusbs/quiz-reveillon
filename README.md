# Quiz de Réveillon

Quiz em Expo (iOS, Android e Web) para jogar em casal ou em grupo, no mesmo aparelho.

## Rodar

```
npm ci
npx expo start
```

Na web: setas movem o foco, 1 a 4 respondem, F alterna a tela cheia.

## Verificar

```
npm run lint
npm run typecheck
npm test
npm run build:web
```

## Publicação

Cada integração na `main` publica a versão web no GitHub Pages depois que lint, tipos,
testes, auditoria e build passam. Uma única vez, em **Settings > Pages > Source**,
escolha **GitHub Actions**.

As respostas fazem parte do aplicativo publicado: quem inspecionar o código consegue vê-las.
