import Wirecheck from './Wirecheck.jsx';
import Capproof from './Capproof.jsx';
import Tokentax from './Tokentax.jsx';
import Mcpfuzz from './Mcpfuzz.jsx';
import Agentreplay from './Agentreplay.jsx';
import Snapfind from './Snapfind.jsx';
import Swarmgrid from './Swarmgrid.jsx';
import JustAPage from './JustAPage.jsx';
import '../styles/worlds.css';

export const demos = { wirecheck: Wirecheck, capproof: Capproof, tokentax: Tokentax, mcpfuzz: Mcpfuzz, agentreplay: Agentreplay, snapfind: Snapfind, swarmgrid: Swarmgrid, 'just-a-page': JustAPage };
export const paint = (p) => ({ '--paper': p.paper, '--ink': p.ink, '--accent': p.accent });
