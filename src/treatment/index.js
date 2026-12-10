// Treatment pages that have their own full design (layers section, steps story, FAQ...).
// To add one: write data/<id>.js (and a story in stories/ if it needs a new one), then list it here.
import veneers from './data/veneers.js';
import consultation from './data/consultation.js';
import xray from './data/xray.js';
import rootcanal from './data/rootcanal.js';
import fillings from './data/fillings.js';
import cleaning from './data/cleaning.js';
import whitening from './data/whitening.js';
import implants from './data/implants.js';
import crowns from './data/crowns.js';

export const TREATMENTS = { consultation, xray, veneers, rootcanal, fillings, cleaning, whitening, implants, crowns };
