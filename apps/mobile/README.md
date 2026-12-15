# Dwellio Mobile

App mobile do **Dwellio (MVP v1)** construído com **React Native**, **Expo**, **Expo Router**, **TanStack Query**, **Zustand**, **i18next** (`pt-BR` / `en`) e os pacotes internos do monorepo:

- `@dwellio/shared` — DTOs Zod, `AppError`, `ErrorCode` e utilitários compartilhados
- `@dwellio/ui` — Design System universal (`react-native` + `react-native-web`) com tokens centralizados e fonte **Montserrat**

## Pré-requisitos

- **Node.js** 20+ e **npm**
- App **Expo Go** instalado no celular (Android/iOS) ou emulador configurado
- API do Dwellio rodando localmente (`apps/api`)

## Como iniciar

### 1. Instalar dependências e compilar `@dwellio/shared`

Na **raiz do monorepo** (`c:/Projects/dwellio`):

```bash
npm install --legacy-peer-deps
npm run build:shared
```

### 2. Configurar a URL da API

Crie um arquivo `.env` em `apps/mobile/.env` apontando para o IP local da sua máquina na rede (para o Expo Go no celular conseguir acessar a API):

```env
EXPO_PUBLIC_API_URL=http://192.168.X.X:3000
```

> Em emulador Android, use `http://10.0.2.2:3000`. No navegador (`web`), `http://localhost:3000` funciona diretamente.

### 3. Subir o app com Expo

Na raiz do monorepo:

```bash
npm run start -w dwellio-mobile
```

Ou diretamente para uma plataforma:

```bash
npm run android -w dwellio-mobile
npm run ios -w dwellio-mobile
npm run web -w dwellio-mobile
```

Escaneie o QR Code no terminal com o **Expo Go**.

## Testes e Typecheck

```bash
# Typecheck do mobile
npm run typecheck -w dwellio-mobile

# Testes unitários do mobile (i18n, auth store, api client)
npm run test:run -w dwellio-mobile
```

## Estrutura Principal

- `app/` — Rotas do Expo Router (`_layout.tsx`, `index.tsx`, `login.tsx`, `register.tsx`, `home-setup.tsx`, `home.tsx`)
- `src/api/` — Clients tipados consumindo `@dwellio/shared`
- `src/lib/` — `api-client.ts` (refresh automático em `401`), `token-storage.ts` (`expo-secure-store`), `query-client.ts`
- `src/stores/` — Estado global de autenticação (`useAuthStore` com Zustand)
- `src/i18n/` — Dicionários `pt-BR.json` e `en.json` com detecção automática de idioma via `expo-localization`
