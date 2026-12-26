import * as migration_20260630_185931 from './20260630_185931';
import * as migration_20260703_073613 from './20260703_073613';
import * as migration_20260721_173543 from './20260721_173543';
import * as migration_20260728_163121 from './20260728_163121';
import * as migration_20260731_140105 from './20260731_140105';
import * as migration_20260803_114245 from './20260803_114245';
import * as migration_20260805_173024 from './20260805_173024';
import * as migration_20260919_154203 from './20260919_154203';
import * as migration_20260922_072258 from './20260922_072258';
import * as migration_20260928_143853 from './20260928_143853';
import * as migration_20261023_135950 from './20261023_135950';
import * as migration_20261226_124335_add_utm_to_consultations from './20261226_124335_add_utm_to_consultations';

export const migrations = [
  {
    up: migration_20260630_185931.up,
    down: migration_20260630_185931.down,
    name: '20260630_185931',
  },
  {
    up: migration_20260703_073613.up,
    down: migration_20260703_073613.down,
    name: '20260703_073613',
  },
  {
    up: migration_20260721_173543.up,
    down: migration_20260721_173543.down,
    name: '20260721_173543',
  },
  {
    up: migration_20260728_163121.up,
    down: migration_20260728_163121.down,
    name: '20260728_163121',
  },
  {
    up: migration_20260731_140105.up,
    down: migration_20260731_140105.down,
    name: '20260731_140105',
  },
  {
    up: migration_20260803_114245.up,
    down: migration_20260803_114245.down,
    name: '20260803_114245',
  },
  {
    up: migration_20260805_173024.up,
    down: migration_20260805_173024.down,
    name: '20260805_173024',
  },
  {
    up: migration_20260919_154203.up,
    down: migration_20260919_154203.down,
    name: '20260919_154203',
  },
  {
    up: migration_20260922_072258.up,
    down: migration_20260922_072258.down,
    name: '20260922_072258',
  },
  {
    up: migration_20260928_143853.up,
    down: migration_20260928_143853.down,
    name: '20260928_143853',
  },
  {
    up: migration_20261023_135950.up,
    down: migration_20261023_135950.down,
    name: '20261023_135950',
  },
  {
    up: migration_20261226_124335_add_utm_to_consultations.up,
    down: migration_20261226_124335_add_utm_to_consultations.down,
    name: '20261226_124335_add_utm_to_consultations'
  },
];
