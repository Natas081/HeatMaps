# HEAT Analytics Sebrae

Painel local de analytics para demonstrar como usuários interagem com um site do Sebrae. O projeto tem duas visualizações:

- Dashboard administrativo com métricas, jornada, progresso e mapa de calor.
- Site do usuário, que envia eventos para o dashboard enquanto alguém navega.

## Requisitos

- Node.js instalado.
- npm instalado.
- Google Chrome ou outro navegador moderno.

## Como ligar o servidor

Abra o terminal dentro da pasta do projeto:

```bash
cd C:\heatmaps
```

Instale as dependências se for a primeira vez usando a máquina:

```bash
npm install
```

Suba o servidor local:

```bash
npm run dev -- --port 5173
```

Depois abra no navegador:

- Dashboard: http://127.0.0.1:5173/?view=dashboard
- Site rastreado: http://127.0.0.1:5173/?view=site

## Abrir automaticamente no Chrome

Também existe um comando pronto:

```bash
npm run open
```

Ele verifica se o servidor está ligado. Se não estiver, liga o servidor na porta `5173` e abre o dashboard no Chrome.

## Como testar o mapa de calor

1. Abra o dashboard em uma aba:

```text
http://127.0.0.1:5173/?view=dashboard
```

2. Abra o site rastreado em outra aba:

```text
http://127.0.0.1:5173/?view=site
```

3. Mexa o mouse, role a página, faça buscas, clique nos cards e avance as etapas do cadastro.

4. Volte ao dashboard. As estatísticas, eventos recentes e mapa de calor serão atualizados com os dados capturados.

## Comandos úteis

Build de produção:

```bash
npm run build
```

Preview do build:

```bash
npm run preview -- --port 5173
```

## Observações

- Os dados são salvos localmente no navegador usando `localStorage`.
- A sincronização entre abas usa `BroadcastChannel`.
- O botão `Resetar Dados` no dashboard limpa os eventos locais.
- Se o Chrome não abrir a página, provavelmente o servidor local não está rodando. Rode `npm run open` ou `npm run dev -- --port 5173`.
