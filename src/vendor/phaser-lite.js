// Phaser allégé : le cœur (sans moteurs physiques, tuiles, son…) plus les deux objets dont le jeu se sert.
// Moins de code à télécharger et à lire au lancement, surtout sur téléphone.
var Phaser = require('phaser/src/phaser-core.js');
Phaser.GameObjects.Particles = require('phaser/src/gameobjects/particles');
Phaser.GameObjects.TileSprite = require('phaser/src/gameobjects/tilesprite/TileSprite');
require('phaser/src/gameobjects/particles/ParticleEmitterFactory');
require('phaser/src/gameobjects/tilesprite/TileSpriteFactory');
module.exports = Phaser;
