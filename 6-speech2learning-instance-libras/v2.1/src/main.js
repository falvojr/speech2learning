// Raiz de composição: é aqui, e só aqui, que as implementações concretas são ligadas ao núcleo.

import { StaticFilesRepository } from './adapters/static-files-repository.js';
import { VLibrasGateway } from './adapters/vlibras-gateway.js';
import { startPlayerPage } from './ui/player-page.js';

// O VLibras precisa começar a carregar antes do evento load da janela, por isso vem primeiro.
const avatar = new VLibrasGateway({ document, window });
avatar.load();

// O catálogo fica em docs/api, dois níveis acima de /player/<versão>/ (no GitHub Pages e local).
const repository = new StaticFilesRepository({
  catalogUrl: new URL('../../api/catalog.json', document.baseURI),
});

startPlayerPage({ document, window, repository, avatar, language: 'pt-BR' });
