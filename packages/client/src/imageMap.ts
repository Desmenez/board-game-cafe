import type {
  AvalonRole,
  CupTheCrabCupValue,
  ExplodingKittensCardType,
  SheriffCard,
  TtrMapId,
  TtrTrainColor,
  WttdEquipmentId,
  WttdHeroClass,
  WttdWeaknessSymbol,
} from 'shared';
import {
  CAMEL_UP_CLOUD_VERSION,
  CODENAMES_PICTURE_CARD_PUBLIC_IDS,
  CODENAMES_PICTURES_CLOUD_VERSION,
  CUP_THE_CRAB_CLOUD_VERSION,
  LOVE_LETTER_BACK_CARD_PUBLIC_ID,
  LOVE_LETTER_CARD_ART_KEYS,
  LOVE_LETTER_CLOUD_VERSION,
  LOVE_LETTER_COVER_CLOUD_VERSION,
  LOVE_LETTER_COVER_PUBLIC_ID,
  ONUW_CLOUD_VERSION,
  SALEM_1692_CARD_ART_KEYS,
  SALEM_1692_CLOUD_VERSION,
  SALEM_1692_TOWN_HALL_ART_KEYS,
  SALEM_1692_TRYAL_ART_KEYS,
  SPYFALL_CLOUD_VERSION,
  SPYFALL_LOCATIONS,
  SUSHI_GO_CARD_ART_KEYS,
  SUSHI_GO_CLOUD_VERSION,
  UP_OR_DOWN_CARD_BACK_VERSION,
  UP_OR_DOWN_CARD_VERSIONS,
  UP_OR_DOWN_COVER_VERSION,
  SABOTEUR_CARD_VERSIONS,
  SABOTEUR_COVER_VERSION,
  SABOTEUR_DRAW_BACK_ID,
  SABOTEUR_DRAW_BACK_VERSION,
  SABOTEUR_CLOUD_FOLDER,
  SABOTEUR_GOLD_TOKEN_VERSIONS,
  SABOTEUR_GOAL_BACK_ID,
  SABOTEUR_GOAL_BACK_VERSION,
  SABOTEUR_ROLE_BACK_ID,
  SABOTEUR_ROLE_BACK_VERSION,
  SABOTEUR_GOLD_BACK_ID,
  SABOTEUR_GOLD_BACK_VERSION,
  THIRTEEN_CLUES_ALL_CARDS,
  THIRTEEN_CLUES_CARD_BACK_VERSION,
  THIRTEEN_CLUES_CARD_VERSIONS,
  THIRTEEN_CLUES_COVER_VERSION,
  THIRTEEN_CLUES_DEDUCTION_SHEET_VERSION,
  THIRTEEN_CLUES_TOKEN_VERSION,
  SEA_SALT_AND_PAPER_CARD_BACK_VERSION,
  SEA_SALT_AND_PAPER_CLOUD_FOLDER,
  SEA_SALT_AND_PAPER_COVER_VERSION,
  SEA_SALT_AND_PAPER_TABLE_BG_VERSION,
  SSAP_BASE_CARD_DEFS,
  SSAP_CARD_VERSIONS,
  SSAP_EXTRA_PEPPER_CARD_DEFS,
  SSAP_EXTRA_SALT_CARD_DEFS,
  GOODCRITTERS_CARD_ASSETS,
  GOODCRITTERS_COVER,
  GOODCRITTERS_CRITTERS,
  GOODCRITTERS_STANDEE_ASSETS,
  GOODCRITTERS_TOKEN_ASSETS,
  goodCrittersCloudinaryUrl,
  SIX_NIMMT_BULLHEAD_VERSION,
  SIX_NIMMT_CARD_BACK_VERSION,
  SIX_NIMMT_CARD_VERSIONS,
  SIX_NIMMT_CLOUD_FOLDER,
  SIX_NIMMT_COVER_VERSION,
  SIX_NIMMT_FULL_DECK_MAX,
  SIX_NIMMT_TABLE_BG_VERSION,
  CASTLE_COMBO_CARD_DEFS,
  CASTLE_COMBO_CARD_VERSIONS,
  CASTLE_COMBO_CLOUD_FOLDER,
  CASTLE_COMBO_COVER_VERSION,
  CASTLE_COMBO_SCOREPAD_VERSION,
  CASTLE_COMBO_TOKEN_VERSIONS,
  DFD_BADGE_VERSIONS,
  DFD_BACK_VERSIONS,
  DFD_DIGIT_VERSIONS,
  DFD_ICON_VERSIONS,
  DFD_PALEO_COLORS,
  DFD_SPECIES_ORDER,
  DFD_TILE_VERSIONS,
  DFD_TOKEN_VERSIONS,
  DIGGING_FOR_DINOS_CLOUD_FOLDER,
  DIGGING_FOR_DINOS_COVER_VERSION,
  dfdEraTilePrototypes,
  SOLSTIS_COVER,
  SOLSTIS_LAND_ASSETS,
  SOLSTIS_LAND_BACK_ASSET,
  SOLSTIS_RAINBOW_ASSET,
  SOLSTIS_SPIRIT_ASSETS,
  SOLSTIS_SPIRIT_BACK_ASSET,
  SOLSTIS_SPIRITS_REFERENCE_ASSET,
  solstisAssetPath,
  SD_CARD_BACK_VERSIONS,
  SD_CARD_DEFS,
  SD_CARD_VERSIONS,
  SD_MISC_VERSIONS,
  SD_TOKEN_COLORS,
  SD_TOKEN_FILE_BY_COLOR,
  SD_TOKEN_FILE_VERSIONS,
  SPLENDOR_DUEL_BOARD_BACK_VERSION,
  SPLENDOR_DUEL_BOARD_FRONT_VERSION,
  SPLENDOR_DUEL_CLOUD_FOLDER,
  SPLENDOR_DUEL_COVER_VERSION,
  BREAK_THE_CODE_CLOUD_FOLDER,
  BREAK_THE_CODE_COVER_VERSION,
  BREAK_THE_CODE_GUIDE_VERSIONS,
  BREAK_THE_CODE_NOTEPAD_VERSION,
  BREAK_THE_CODE_QUESTION_BACK_VERSION,
  BREAK_THE_CODE_QUESTION_FRONT_VERSION,
  BREAK_THE_CODE_REFERENCE_GUIDE_VERSION,
  BREAK_THE_CODE_SCREEN_VERSION,
  BREAK_THE_CODE_TILE_VERSIONS,
} from 'shared';

import type { CamelUpColor } from 'shared';
import {
  SPLENDOR_COVER_PUBLIC_ID,
  SPLENDOR_CHIP_PUBLIC_IDS,
  SPLENDOR_DECK_BACK_PUBLIC_IDS,
  SPLENDOR_DEV_PUBLIC_IDS,
  SPLENDOR_NOBLE_BACK_PUBLIC_ID,
  SPLENDOR_NOBLE_PUBLIC_IDS,
} from './games/splendor/splendorImageIds';

const cloudName = 'dpkqjlk3g';
const cloudinaryBase = cloudName
  ? `https://res.cloudinary.com/${cloudName}/image/upload/q_auto/f_auto`
  : '';

function cloudinaryImage(publicId: string): string {
  return cloudinaryBase ? `${cloudinaryBase}/${publicId}` : '';
}

/** One Night Ultimate Werewolf — publicId อยู่ภายใต้ `${ONUW_CLOUD_VERSION}/` */
export function onuwRoleCardUrl(artKey: string): string {
  return cloudinaryImage(`${ONUW_CLOUD_VERSION}/${artKey}`);
}

export function onuwCardBackUrl(): string {
  return cloudinaryImage(`${ONUW_CLOUD_VERSION}/back-card_uopawc`);
}

/** CS Files — evidence (brown) / means (blue) card art */
export function csFilesCardUrl(publicId: string, version: number): string {
  return cloudinaryImage(`v${version}/${publicId}`);
}

/** Sheriff of Nottingham — หัว Sheriff ข้างแถวผู้เล่น */
export const sheriffHeadImageUrl = cloudinaryImage('v1775815360/sheriff-head_ykpuuy');

/** Distinct Loyal Servant arts — order must match `AVALON_LOYAL_SERVANT_PORTRAIT_COUNT` on server. */
export const loyalServantPortraitUrls = [
  cloudinaryImage('v1774628592/loyal-servant_xuywyw'),
  cloudinaryImage('v1774628592/loyal-servant-2_t9bjw4'),
  cloudinaryImage('v1774628592/loyal-servant-3_vprffq'),
  cloudinaryImage('v1774628592/loyal-servant-4_gtwgva'),
  cloudinaryImage('v1774628592/loyal-servant-5_egpnd6'),
] as const;

/** Distinct Minion arts — order must match `AVALON_MINION_PORTRAIT_COUNT` on server. */
export const minionPortraitUrls = [
  cloudinaryImage('v1774628592/minion-of-mordred_y0gw59'),
  cloudinaryImage('v1774628592/minion-of-mordred-2_xmu2c5'),
  cloudinaryImage('v1774628592/minion-of-mordred-3_zimupu'),
] as const;

const AVALON_STATIC_ROLE_PORTRAITS: Record<
  Exclude<AvalonRole, 'loyal_servant' | 'minion'>,
  string
> = {
  merlin: cloudinaryImage('v1774628592/merlin_rxlhn5'),
  percival: cloudinaryImage('v1774628592/percival_ikzpaa'),
  lancelot_loyal: cloudinaryImage('v1774628592/lancelot-loyal_sqzq54'),
  assassin: cloudinaryImage('v1774628592/assassin_h5y9qq'),
  morgana: cloudinaryImage('v1774628592/morgana_sfhgjv'),
  mordred: cloudinaryImage('v1774628592/mordred_gzlrp7'),
  oberon: cloudinaryImage('v1774628592/oberon_fmvdxm'),
  lancelot_evil: cloudinaryImage('v1774628592/lancelot-minion_zpskfc'),
};

/** Card art URL for a role; `portraitVariant` indexes variant pools for loyal_servant / minion. */
export function getAvalonRolePortraitUrl(role: AvalonRole, portraitVariant?: number): string {
  const v = portraitVariant ?? 0;
  if (role === 'loyal_servant') {
    const list = loyalServantPortraitUrls;
    return list[Math.min(v, list.length - 1)]!;
  }
  if (role === 'minion') {
    const list = minionPortraitUrls;
    return list[Math.min(v, list.length - 1)]!;
  }
  return AVALON_STATIC_ROLE_PORTRAITS[role];
}

export const imageMap = {
  avalon: {
    cover: cloudinaryImage('v1774628592/cover_pkoxtl'),
    roleCardBack: cloudinaryImage('v1774628592/back-card_s1utxg'),
    role: {
      ...AVALON_STATIC_ROLE_PORTRAITS,
      loyalServantPortraits: loyalServantPortraitUrls,
      minionPortraits: minionPortraitUrls,
    },
    quest: {
      success: cloudinaryImage('v1774628592/success_vfhocc'),
      fail: cloudinaryImage('v1774628592/fail_uz50fd'),
    },
    /** Subtle guard art — team vote “ไป Quest” cards (and similar UI) */
    questHistoryGuard: cloudinaryImage('v1774631535/guard_p4mgx6'),
    /** Lady of the Lake — โมดัลประกาศ */
    ladyOfTheLake: cloudinaryImage('v1774628592/lady-of-the-lake_w2mh7u'),
  },

  /** Exploding Kittens — Cloudinary upload version `v1774699068` */
  explodingKittens: (() => {
    const v = 'v1774699068';
    const ek = (publicId: string, version = v) => cloudinaryImage(`${version}/${publicId}`);
    const cards = {
      exploding_kitten: ek('exploding_r3byrt'),
      defuse: ek('defuse_vn9ayz'),
      attack: ek('attack_wvtr8b'),
      skip: ek('skip_rjws3b'),
      shuffle: ek('shuffle_jffsvu'),
      see_future: ek('see-the-future_ul128y'),
      favor: ek('favor_ghdwrg'),
      targeted_attack: ek('targeted-attack-2x_ooqqer'),
      draw_from_bottom: ek('draw-from-the-bottom_ajbfbn'),
      alter_future: ek('alter-the-future_w5lpxt'),
      nope: ek('nope_yfs5xr'),
      feral_cat: ek('feral-cat_psabha'),
      cat_taco: ek('tacocat_yjshrw'),
      cat_melon: ek('cattermelon_f7t7it'),
      cat_beard: ek('beard-cat_krqkrp'),
      cat_rainbow: ek('rainbow-ralphing-cat_lokj5x'),
      cat_potato: ek('hairy-potato-cat_jkerzf'),
      barking_kitten: ek('barking-kitten_mgl5pk'),
      bury: ek('bury_buesbc'),
      ill_take_that: ek('i-will-take-that_xy9rx5'),
      personal_attack_3x: ek('personal-attack_kteilp'),
      potluck: ek('potluck_ruakex'),
      share_future_3x: ek('share-the-future_fay5in'),
      super_skip: ek('super-skip_x4od8o'),
      tower_of_power: ek('tower-of-power_azmvxz'),
      alter_future_now: ek('alter-the-future-now_higdsg'),
      streaking_kitten: ek('streaking-kitten_mwvrgb', 'v1786089444'),
      see_future_5x: ek('see-the-future-5x_gjnuey', 'v1786089443'),
      alter_future_5x: ek('alter-the-future-5x_fgmlvq', 'v1786089437'),
      swap_top_bottom: ek('swap-top-and-bottom_nms5d4', 'v1786089444'),
      garbage_collection: ek('garbage-collection_zf2lya', 'v1786089440'),
      catomic_bomb: ek('catomic-bomb_jqq5hp', 'v1786089437'),
      curse_of_the_cat_butt: ek('curse-of-the-cat-butt_mcpj9y', 'v1786089438'),
      mark: ek('mark_hhi5cj', 'v1786089442'),
      imploding_kitten: ek('imploding-kitten_hnfhwy', 'v1786089442'),
      reverse: ek('reverse_g4vu3a', 'v1786089442'),
      /** Zombie Kittens card arts (uploaded ~v1786089437–9445) */
      zombie_kitten: ek('zombie-kitten_p1cck2', 'v1786089445'),
      attack_of_the_dead: ek('attack-of-the-dead_lsvnqb', 'v1786089437'),
      feed_the_dead: ek('feed-the-dead-now_tyca5p', 'v1786089440'),
      grave_robber: ek('grave-robber_luimmq', 'v1786089441'),
      clairvoyance: ek('clairvoyance-now_x88cfp', 'v1786089438'),
      clone: ek('clone_uymf1r', 'v1786089438'),
      dig_deeper: ek('dig-deeper_re3fdr', 'v1786089439'),
      shuffle_now: ek('shuffle-now_xyjm8w', 'v1786089443'),
    } satisfies Record<ExplodingKittensCardType, string>;
    return {
      cover: ek('cover_awa2ej'),
      cardBack: ek('back-card_hsyivz'),
      /** GIF ระเบิด — อัปโหลดคนละเวอร์ชันกับการ์ด jpg (`v1774699047`) */
      catExplode: cloudinaryImage('v1774699047/cat-explode_n7ms0t.gif'),
      cards,
    };
  })(),

  codenames: {
    cover: cloudinaryImage('v1777557982/cover_v1euj7.jpg'),
    roleCards: {
      redTeam: cloudinaryImage('v1777557982/red_xqkllh'),
      blueTeam: cloudinaryImage('v1777557982/blue_zufyzo'),
      wrongNeutral: cloudinaryImage('v1777557982/white_x2evww'),
      assassin: cloudinaryImage('v1777557982/black_ccsbmn'),
    },
    pictureCards: Object.fromEntries(
      CODENAMES_PICTURE_CARD_PUBLIC_IDS.map((id) => [
        id,
        cloudinaryImage(`${CODENAMES_PICTURES_CLOUD_VERSION}/${id}`),
      ]),
    ) as Record<(typeof CODENAMES_PICTURE_CARD_PUBLIC_IDS)[number], string>,
  },
  /** Coup — versioned Cloudinary URLs (each public_id has its own version). */
  coup: {
    cover: cloudinaryImage('v1798798019/coup-cover'),
    cardBack: cloudinaryImage('v1798798018/coup-back-card'),
    cardBackColor: cloudinaryImage('v1798798018/coup-back-card-color'),
    roles: {
      duke: [
        cloudinaryImage('v1798798010/coup-duke-1'),
        cloudinaryImage('v1798798010/coup-duke-2'),
        cloudinaryImage('v1798798011/coup-duke-3'),
        cloudinaryImage('v1798798013/coup-duke-4'),
        cloudinaryImage('v1798798013/coup-duke-5'),
      ],
      assassin: [
        cloudinaryImage('v1798798014/coup-assassin-1'),
        cloudinaryImage('v1798798015/coup-assassin-2'),
        cloudinaryImage('v1798798015/coup-assassin-3'),
        cloudinaryImage('v1798798015/coup-assassin-4'),
        cloudinaryImage('v1798798018/coup-assassin-5'),
      ],
      captain: [
        cloudinaryImage('v1798798013/coup-captain-1'),
        cloudinaryImage('v1798798015/coup-captain-2'),
        cloudinaryImage('v1798798015/coup-captain-3'),
        cloudinaryImage('v1798798015/coup-captain-4'),
        cloudinaryImage('v1798798015/coup-captain-5'),
      ],
      ambassador: [
        cloudinaryImage('v1798798017/coup-ambassador-1'),
        cloudinaryImage('v1798798017/coup-ambassador-2'),
        cloudinaryImage('v1798798017/coup-ambassador-3'),
        cloudinaryImage('v1798798017/coup-ambassador-4'),
        cloudinaryImage('v1798798017/coup-ambassador-5'),
      ],
      contessa: [
        cloudinaryImage('v1798798012/coup-contessa-1'),
        cloudinaryImage('v1798798013/coup-contessa-2'),
        cloudinaryImage('v1798798012/coup-contessa-3'),
        cloudinaryImage('v1798798013/coup-contessa-4'),
        cloudinaryImage('v1798798013/coup-contessa-5'),
      ],
      inquisitor: [
        cloudinaryImage('v1798798010/coup-inquisitor-1'),
        cloudinaryImage('v1798798010/coup-inquisitor-2'),
        cloudinaryImage('v1798798010/coup-inquisitor-3'),
        cloudinaryImage('v1798798010/coup-inquisitor-4'),
        cloudinaryImage('v1798798010/coup-inquisitor-5'),
      ],
    },
  },

  /**
   * Sheriff of Nottingham — Cloudinary `v1775814353`
   * ภาพ rye / pumpernickel / royal rooster / golden apples / bleu cheese / ขนมปังพื้นฐาน ฯลฯ
   * ใช้ในสำรับตามจำนวนผู้เล่น — เกม 3–4 คนไม่มีการ์ดสายขยายบางชนิด (ดู `buildDeck` ฝั่ง server)
   */
  sheriffOfNottingham: (() => {
    const v = 'v1775814353';
    const sh = (publicId: string) => cloudinaryImage(`${v}/${publicId}`);
    const cards = {
      apple: sh('apples_yqh7ge'),
      cheese: sh('cheese_scoljg'),
      bread: sh('bread_vve2fg'),
      chicken: sh('chicken_uwavji'),
      pepper: sh('pepper_zo6vzm'),
      mead: sh('mead_rhwvje'),
      silk: sh('silk_zec9wn'),
      crossbow: sh('crossbow_q8sg1d'),
      feast_plate: sh('feast-plate_lwmf89'),
      dragon_pepper: sh('dragon-pepper_mkjdvq'),
      brimstone_oil: sh('brimstone-oil_u5ro5n'),
      olive_oil: sh('olive-oil_bpl4il'),
      strawberry_mead: sh('strawberry-mead_yurapc'),
      golden_silk: sh('golden-silk_wyvue3'),
      heavy_crossbow: sh('heavy-crossbow_rvv4wg'),
      prince_johns_sword: sh('prince-john_s-sword_w0p1o2'),
      green_apples: sh('green-apples_cb66fc'),
      golden_apples: sh('golder-apples_n7bvbp'),
      bleu_cheese: sh('bleu-cheese_zx3q9u'),
      gouda_cheese: sh('gouda-cheese_trq7fr'),
      rye_bread: sh('rye-bread_fkptjj'),
      pumpernickel_bread: sh('pumpernickel-bread_n3qpoa'),
      royal_rooster: sh('royal-rooster_rsvojc'),
    } satisfies Record<SheriffCard['type'], string>;
    return {
      cover: sh('cover_pwhivm'),
      cardBack: sh('back-card_x5p39w'),
      cards,
    };
  })(),

  insider: {
    cover: cloudinaryImage('v1775788472/cover_fucyzs'),
    master: cloudinaryImage('v1775788472/master_e3pmpj'),
    insider: cloudinaryImage('v1775788472/insider_yeax78'),
    common: cloudinaryImage('v1775788472/commons_fsrnpq'),
  },

  csFiles: {
    cover: cloudinaryImage('v1784802617/cover_yr0dib.jpg'),
    badge: cloudinaryImage('v1784634897/badge_yeanmu.jpg'),
    roleBack: cloudinaryImage('v1784634894/role-back-card_h834ji.jpg'),
    roles: {
      forensic: cloudinaryImage('v1784634894/role-forensic-scientist_db2kdp.jpg'),
      murderer: cloudinaryImage('v1784634894/role-murderer_xlbckt.jpg'),
      investigator: cloudinaryImage('v1784634894/role-investigator_yuep1w.jpg'),
      accomplice: cloudinaryImage('v1784634894/role-accomplice_tf4msn.jpg'),
      witness: cloudinaryImage('v1784634894/role-witness_y532dm.jpg'),
    },
  },

  /** Ticket to Ride — card arts + game cover */
  ticketToRide: (() => {
    const t = (publicId: string) => cloudinaryImage(publicId);
    const trainCards: Record<TtrTrainColor, string> = {
      red: t('red_p9ghkb'),
      white: t('white_bh95wt'),
      yellow: t('yellow_xwyu5f'),
      black: t('black_z6flyp'),
      blue: t('blue_imz18u'),
      green: t('green_cpd3qv'),
      orange: t('orange_druook'),
      purple: t('pink_r91xvx'),
      locomotive: t('rainbow_bmuxn7'),
    };
    /** Printed board art per map id — overlays are calibrated against these exact crops. */
    const maps: Record<TtrMapId, string> = {
      'united-states': t('v1785317756/map-united-states_jcowip'),
      europe: t('v1785317691/map-europe_h5tijj'),
      india: t('v1785317696/map-india_rma5ac'),
      japan: t('v1786241610/map-japan_vc7lwd'),
    };
    /** Destination ticket front template per map (route + points overlaid in UI). */
    const destinationCardFronts: Record<TtrMapId, string> = {
      'united-states': t('v1785377381/destination-template-united-states_hurqzg'),
      europe: t('v1785462671/destination-template-europe_sxbcrj'),
      /**
       * India board art is portrait; source file is landscape with the map on its side.
       * `a_90` stands the map upright (delivered as 379×621).
       */
      india: t('a_90/v1785463603/destination-template-india_pzfpyv'),
      japan: t('v1786244321/destinations-japan_qaqx7g'),
    };
    return {
      cover: t('cover_ouh48b'),
      maps,
      destinationCardFronts,
      destinationCardBack: t('v1776875450/destination-back-card_qf6avq'),
      trainCardBack: t('train-back-card_ehyfmu'),
      trainCards,
    };
  })(),

  /** Name It — Cloudinary upload version `v1775560713` */
  nameIt: {
    /** ค่าเดียวกับ `imageBase` ที่ส่งจาก server (ใช้ประกอบ `${imageBase}/${imageId}.jpg`) */
    imageBase: cloudinaryImage('v1775560713'),
    cover: cloudinaryImage('v1775560713/cover_y4pidu.jpg'),
    cardBack: cloudinaryImage('v1775560713/back-card_fjozcp.jpg'),
  },

  /** Hues and Cues — Cloudinary upload version `v1775805189` */
  huesAndCues: {
    cover: cloudinaryImage('v1775805189/cover_h1chxq.jpg'),
  },

  /**
   * Welcome to the Dungeon — Cloudinary `v1776052607`
   * มอนสเตอร์ใช้ **พลังเป็น key** (1–7, 9); ไม่มี asset ชื่อ `monster-8` — พลัง 9 ใช้ `monster-9_*`
   */
  welcomeToTheDungeon: (() => {
    const v = 'v1776052607';
    const w = (publicId: string) => cloudinaryImage(`${v}/${publicId}`);
    const monsterByPower = {
      1: w('monster-1_q31ig6'),
      2: w('monster-2_ioe3lb'),
      3: w('monster-3_s18cer'),
      4: w('monster-4_lox4si'),
      5: w('monster-5_psrhv9'),
      6: w('monster-6_diufdq'),
      7: w('monster-7_icb272'),
      9: w('monster-9_rp6tej'),
    } as const satisfies Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 9, string>;
    const weaknessIconBySymbol = {
      torch: w('icon-torch_wxheig'),
      holy_grail: w('icon-holy-grail_z861wv'),
      war_hammer: w('icon-war-hammer_poiqdr'),
      invisibility_cloak: w('icon-invisibility-cloak_rxu2mx'),
      demonic_pact: w('icon-demonic-pact_hnopme'),
      dragon_spear: w('icon-dragon-spear_hby9mp'),
    } as const satisfies Record<WttdWeaknessSymbol, string>;
    const heroes: Record<WttdHeroClass, string> = {
      warrior: w('warrior_sw9hmv'),
      barbarian: w('barbarian_kdryo2'),
      mage: w('mage_jfjstj'),
      rogue: w('rogue_rr1ysv'),
    };
    const equipment = {
      warrior_dragon_spear: w('warrior-dragon-spear_gkdukd'),
      warrior_holy_grail: w('warrior-holy-grail_v1zuil'),
      warrior_knight_shield: w('warrior-knight-shield_eysacs'),
      warrior_plate_armor: w('warrior-plate-armor_jgyexs'),
      warrior_torch: w('warrior-torch_uh7ghy'),
      warrior_vorpal_sword: w('warrior-vorpal-sword_ijmxev'),
      barbarian_chainmail: w('barbarian-chainmail_qvoeeh'),
      barbarian_healing_potion: w('barbarian-healing-potion_bw5fbh'),
      barbarian_leather_shield: w('barbarian-leather-shield_z5rznz'),
      barbarian_torch: w('barbarian-torch_ibh2bw'),
      barbarian_vorpal_axe: w('barbarian-vorpal-axe_nl1tje'),
      barbarian_war_hammer: w('barbarian-war-hammer_wpfsi7'),
      mage_demonic_pact: w('mage-demonic-pact_hrensf'),
      mage_polymorph: w('mage-polymorph_wk1iqo'),
      mage_bracelet: w('mage-bracelet_ctmag2'),
      mage_holy_grail: w('mage-holy-grail_x3v4ux'),
      mage_wall_of_fire: w('mage-wall-of-fire_f7qeya'),
      mage_omnipotence: w('mage-omnipotence_vxbtwc'),
      rogue_buckler: w('rogue-buckler_pt6v74'),
      rogue_vorpal_dagger: w('rogue-vorpal-dagger_g6ihcg'),
      rogue_invisibility_cloak: w('rogue-invisibility-cloak_fjfm4v'),
      rogue_healing_potion: w('rogue-healing-potion_mekpbb'),
      rogue_mithril_armor: w('rogue-mithril-armor_q7rxih'),
      rogue_ring_of_power: w('rogue-ring-of-power_ysmbkx'),
    } as const satisfies Record<WttdEquipmentId, string>;
    return {
      cover: w('cover_llot6w'),
      cardBack: w('back-card_srtu0r'),
      aide: w('aide_sol9wv'),
      heroes,
      equipment,
      monsterByPower,
      weaknessIconBySymbol,
    };
  })(),

  /** Flip 7 — Cloudinary public IDs (no version pin) */
  flip7: (() => {
    const f = (publicId: string) => cloudinaryImage(publicId);
    const number = {
      0: f('0_ww7how'),
      1: f('1_fzpigd'),
      2: f('2_bjtawj'),
      3: f('3_huseff'),
      4: f('4_h7qxi9'),
      5: f('5_a2pdre'),
      6: f('6_ltkchp'),
      7: f('7_sqlats'),
      8: f('8_nfbg8o'),
      9: f('9_fm1qpe'),
      10: f('10_f4ke8d'),
      11: f('11_dqoeeq'),
      12: f('12_f0cdnk'),
    } as const;
    const special = {
      secondChance: f('second-chance_dwhjlk'),
      discard: f('discard_r0ckpu'),
      freeze: f('freeze_ifub9u'),
      flip3: f('flip-3_dcxjay'),
      flip4: f('flip-4_gvz11w'),
      justOneMore: f('just-one-more_uly0tp'),
      steal: f('steal_yriwe6'),
      plus10: f('plus-10_vxp3km'),
      plus8: f('plus-8_qtctvg'),
      plus6: f('plus-6_u3mbge'),
      plus4: f('plus-4_uc6qkb'),
      plus2: f('plus-2_cuuid0'),
      x2: f('x2_phvdx9'),
    } as const;
    return {
      cover: f('cover_uj4rum'),
      cardBack: f('back-card_l3otic'),
      number,
      special,
    };
  })(),

  oneNightUltimateWerewolf: {
    cover: cloudinaryImage('v1777643831/cover-1_k3n3lz.jpg'),
    cardBack: cloudinaryImage(`${ONUW_CLOUD_VERSION}/back-card_uopawc`),
  },

  /** Abracada…What? — v1776529785 */
  abracawhat: (() => {
    const f = (publicId: string) => cloudinaryImage(publicId);
    const v = 'v1776529785';
    const spell = {
      1: f(`${v}/1_teovgj`),
      2: f(`${v}/2_dnofvx`),
      3: f(`${v}/3_s2cssm`),
      4: f(`${v}/4_hyjkmk`),
      5: f(`${v}/5_uuhvql`),
      6: f(`${v}/6_vrti0w`),
      7: f(`${v}/7_sw7pwv`),
      8: f(`${v}/8_sbaa5n`),
    } as const;
    return {
      cover: f(`${v}/cover_edcqew`),
      spell,
    };
  })(),
  camelUp: (() => {
    const f = (publicId: string) => cloudinaryImage(publicId);
    const v = CAMEL_UP_CLOUD_VERSION;
    const legBetArt = {
      green: {
        5: f(`${v}/green-5_m5ez3j`),
        3: f(`${v}/green-3_nj51ys`),
        2: f(`${v}/green-2_puiq56`),
      },
      blue: { 5: f(`${v}/blue-5_u79vbq`), 3: f(`${v}/blue-3_kp65ex`), 2: f(`${v}/blue-2_hssnjp`) },
      yellow: {
        5: f(`${v}/yellow-5_lxdyig`),
        3: f(`${v}/yellow-3_d0wx8o`),
        2: f(`${v}/yellow-2_pappdk`),
      },
      white: {
        5: f(`${v}/white-5_r3epoq`),
        3: f(`${v}/white-3_tmt2rx`),
        2: f(`${v}/white-2_nx483w`),
      },
      orange: {
        5: f(`${v}/orange-5_zuxlhe`),
        3: f(`${v}/orange-3_gvh1wo`),
        2: f(`${v}/orange-2_sdwggy`),
      },
    } satisfies Record<CamelUpColor, Record<2 | 3 | 5, string>>;
    return {
      cover: f('v1781249764/cover_nqk5ba'),
      map: f('v1781249476/map_lqtjbm'),
      oasis: f('v1780117799/oasis-1_luljbh'),
      mirage: f('v1780117797/oasis-2_g4blo0'),
      coins: {
        1: f('v1780117798/coin-1_mpnclj'),
        2: f('v1780117798/coin-2_czmejd'),
        3: f('v1780117798/coin-3_u1rvuo'),
      },
      legBet: legBetArt,
    };
  })(),
  cupTheCrab: (() => {
    const f = (publicId: string) => cloudinaryImage(publicId);
    const v = CUP_THE_CRAB_CLOUD_VERSION;
    const cups: Record<CupTheCrabCupValue, string> = {
      1: f(`${v}/1_wrfl0h`),
      2: f(`${v}/2_vuvlsx`),
      3: f(`${v}/3_kkprx6`),
      4: f(`${v}/4_armipa`),
      5: f(`${v}/5_nbxqeb`),
      6: f(`${v}/6_sjziz5`),
      8: f(`${v}/8_wpkrl2`),
      10: f(`${v}/10_lb56rw`),
    };
    return {
      cover: f(`${v}/cover_cvy1xh`),
      cardBack: f(`${v}/back-card_aepo6m`),
      crab: f(`${v}/cup-crab_f0xnkn`),
      octopus: f(`${v}/bottle-octopus_rqn5fa`),
      bottle: f(`${v}/bottle_bz8rvh`),
      cups,
    };
  })(),

  /** Fugitive — board-game-cafe/fugitive (hideout cards 0–42) */
  fugitive: (() => {
    const f = (publicId: string) => cloudinaryImage(publicId);
    const cardPublicIds: Record<number, string> = {
      0: '00_rshtt9',
      1: '01_pvlaiy',
      2: '02_xrtlh1',
      3: '03_dlgeob',
      4: '04_ue9fp2',
      5: '05_uutlvk',
      6: '06_pp4qc1',
      7: '07_msftoh',
      8: '08_nqabzb',
      9: '09_qdkldx',
      10: '10_kraerm',
      11: '11_sb7vpj',
      12: '12_sz07tw',
      13: '13_l5llho',
      14: '14_pqsdrr',
      15: '15_vucdqm',
      16: '16_plojth',
      17: '17_br5alo',
      18: '18_iuough',
      19: '19_v0rq6q',
      20: '20_i9o2kz',
      21: '21_x02bqe',
      22: '22_iw1jus',
      23: '23_wzfygw',
      24: '24_jkr68p',
      25: '25_lrmik6',
      26: '26_su2u1b',
      27: '27_xa4dmv',
      28: '28_nbpjbe',
      29: '29_znujsn',
      30: '30_sejkbr',
      31: '31_ceza8r',
      32: '32_tf5ysx',
      33: '33_w60bzn',
      34: '34_rirh08',
      35: '35_ugcghz',
      36: '36_anqwxh',
      37: '37_gv2wxv',
      38: '38_cb0cx5',
      39: '39_wohues',
      40: '40_u8zf1y',
      41: '41_b6vzbu',
      42: '42_yb0t4s',
    };
    const cards = Object.fromEntries(
      Object.entries(cardPublicIds).map(([n, id]) => [Number(n), f(id)]),
    ) as Record<number, string>;
    return {
      cover: f('v1782402508/cover_vsaue7'),
      cardBack: f('v1782402461/back-card_vjdclw'),
      cards,
    };
  })(),

  /** Splendor — board-game-cafe/splendor */
  splendor: (() => {
    const f = (publicId: string) => cloudinaryImage(publicId);
    const devCards = Object.fromEntries(
      Object.entries(SPLENDOR_DEV_PUBLIC_IDS).map(([key, id]) => [key, f(id)]),
    ) as Record<string, string>;
    const nobles = Object.fromEntries(
      Object.entries(SPLENDOR_NOBLE_PUBLIC_IDS).map(([key, id]) => [key, f(id)]),
    ) as Record<string, string>;
    const chips = Object.fromEntries(
      Object.entries(SPLENDOR_CHIP_PUBLIC_IDS).map(([key, id]) => [key, f(id)]),
    ) as Record<string, string>;
    return {
      cover: f(`v1777178930/${SPLENDOR_COVER_PUBLIC_ID}`),
      devCards,
      nobles,
      chips,
      deckBacks: {
        1: f(SPLENDOR_DECK_BACK_PUBLIC_IDS[1]),
        2: f(SPLENDOR_DECK_BACK_PUBLIC_IDS[2]),
        3: f(SPLENDOR_DECK_BACK_PUBLIC_IDS[3]),
      },
      nobleBack: f(SPLENDOR_NOBLE_BACK_PUBLIC_ID),
    };
  })(),

  /** Love Letter — board-game-cafe/love-letter */
  loveLetter: (() => {
    const v = LOVE_LETTER_CLOUD_VERSION;
    const ll = (id: string) => cloudinaryImage(`${v}/${id}`);
    return {
      cover: cloudinaryImage(`${LOVE_LETTER_COVER_CLOUD_VERSION}/${LOVE_LETTER_COVER_PUBLIC_ID}`),
      backCard: ll(LOVE_LETTER_BACK_CARD_PUBLIC_ID),
      cards: {
        guard: ll(LOVE_LETTER_CARD_ART_KEYS.guard),
        priest: ll(LOVE_LETTER_CARD_ART_KEYS.priest),
        baron: ll(LOVE_LETTER_CARD_ART_KEYS.baron),
        handmaid: ll(LOVE_LETTER_CARD_ART_KEYS.handmaid),
        prince: ll(LOVE_LETTER_CARD_ART_KEYS.prince),
        king: ll(LOVE_LETTER_CARD_ART_KEYS.king),
        countess: ll(LOVE_LETTER_CARD_ART_KEYS.countess),
        princess: ll(LOVE_LETTER_CARD_ART_KEYS.princess),
      },
    };
  })(),

  /** Spyfall — board-game-cafe/spyfall */
  spyfall: (() => {
    const v = SPYFALL_CLOUD_VERSION || 'vPLACEHOLDER';
    const sf = (id: string) => cloudinaryImage(`${v}/${id}`);
    return {
      cover: sf('cover_PLACEHOLDER'),
      spyCard: sf('spy-card_PLACEHOLDER'),
      cardBack: sf('card-back_PLACEHOLDER'),
      locations: Object.fromEntries(
        SPYFALL_LOCATIONS.map((loc) => [loc.id, sf(`${loc.artKey}_PLACEHOLDER`)]),
      ) as Record<string, string>,
    };
  })(),

  /** Sushi Go — board-game-cafe/sushi-go */
  sushiGo: (() => {
    const v = SUSHI_GO_CLOUD_VERSION || 'vPLACEHOLDER';
    const sg = (id: string) => cloudinaryImage(`${v}/${id}`);
    return {
      cover: sg('cover_PLACEHOLDER'),
      cardBack: sg('card-back_PLACEHOLDER'),
      cards: Object.fromEntries(
        Object.entries(SUSHI_GO_CARD_ART_KEYS).map(([kind, artKey]) => [kind, sg(artKey)]),
      ) as Record<keyof typeof SUSHI_GO_CARD_ART_KEYS, string>,
    };
  })(),

  /** Salem 1692 — board-game-cafe/salem-1692 */
  salem1692: (() => {
    const v = SALEM_1692_CLOUD_VERSION || 'vPLACEHOLDER';
    const s = (id: string) => cloudinaryImage(`${v}/${id}`);
    return {
      cover: s('cover_fjtyvy'),
      cardBack: s('back-card_gvtxw4'),
      tryalBack: s('tryal_eq9abv'),
      blackCat: s('black-cat_ldyhem'),
      /** Night kill / death token — no separate gavel upload */
      gavel: s('kill_vjmysv'),
      tryals: Object.fromEntries(
        Object.entries(SALEM_1692_TRYAL_ART_KEYS).map(([kind, artKey]) => [kind, s(artKey)]),
      ) as Record<keyof typeof SALEM_1692_TRYAL_ART_KEYS, string>,
      playingCards: Object.fromEntries(
        Object.entries(SALEM_1692_CARD_ART_KEYS).map(([kind, artKey]) => [kind, s(artKey)]),
      ) as Record<keyof typeof SALEM_1692_CARD_ART_KEYS, string>,
      townHall: Object.fromEntries(
        Object.entries(SALEM_1692_TOWN_HALL_ART_KEYS).map(([id, artKey]) => [id, s(artKey)]),
      ) as Record<keyof typeof SALEM_1692_TOWN_HALL_ART_KEYS, string>,
    };
  })(),

  skyTeam: {
    cover: cloudinaryImage('v1784823300/cover_zjvkqa'),
    rolePilot: cloudinaryImage('v1784823233/role-pilot_xmaq6d'),
    roleCopilot: cloudinaryImage('v1784823296/role-co-pilot_vkiiwo'),
    mainBoard: cloudinaryImage('v1784823489/skyteam-main-board_j62rzo'),
    axis: cloudinaryImage('v1784823445/skyteam-axis-indicator_dje0qs'),
    /** Landing gear / flaps / brake slider — OFF right → ON left. */
    switchMarker: cloudinaryImage('v1784895466/skyteam-plane-switch_jp6hwt'),
    approachSky: cloudinaryImage('v1784823197/sky_oofw5n'),
    approachCloud: cloudinaryImage('v1784823097/cloud_lkiw65'),
    approachAirport: cloudinaryImage('v1784823096/airport_gdqsqn'),
    altitude: {
      0: cloudinaryImage('v1784823102/level-0_vlw0ye'),
      1000: cloudinaryImage('v1784823103/level-1000_b5ubag'),
      2000: cloudinaryImage('v1784823103/level-2000_cb9au0'),
      3000: cloudinaryImage('v1784823104/level-3000_qwpsk7'),
      4000: cloudinaryImage('v1784823105/level-4000_hghvwv'),
      5000: cloudinaryImage('v1784823181/level-5000_h9pmjy'),
      6000: cloudinaryImage('v1784823196/level-6000_c2ahpb'),
    } as Record<number, string>,
    planeToken: cloudinaryImage('v1784888702/skyteam-plane-token_on0h55'),
    /** Red ✕ / “not” mark for approach top well (and modules). */
    notToken: cloudinaryImage('v1784888700/skyteam-not-token_i7g2a6'),
    coffeeToken: cloudinaryImage('v1784888699/skyteam-cup-token_vcxvak'),
    rerollToken: cloudinaryImage('v1784888705/skyteam-reroll-token_o1neag'),
    /** Kerosene module track (left of main board) + fuel marker. */
    keroseneBoard: cloudinaryImage('v1784823559/skyteam-kerosene-board_k3vhh9'),
    keroseneMarker: cloudinaryImage('v1784823561/skyteam-kerosene-marker_itwa0b'),
    keroseneLeakMarker: cloudinaryImage('v1784823560/skyteam-kerosene-leak-marker_ovmvhh'),
    /** Intern module board (below main) + token art. */
    internBoard: cloudinaryImage('v1784823486/skyteam-intern-board_xbfzt9'),
    internToken: cloudinaryImage('v1784912074/skyteam-intern-token_en4yb5'),
    /** Ice Brakes overlay (replaces normal brakes). Marker uses SkyTeamTrackMark. */
    iceBrakesBoard: cloudinaryImage('v1784823484/skyteam-ice-brakes-board_h9bpxg'),
    /** Wind ring (right of main board) + blue airplane pointer. */
    windsBoard: cloudinaryImage('v1784823490/skyteam-winds-board_qorpj2'),
    windsPlane: cloudinaryImage('v1784823491/skyteam-winds-plane_d9ym4g'),
    /** Module tokens — `board-game-cafe/sky-team/modules` (scenario card header). */
    modules: {
      kerosene: cloudinaryImage('v1784947309/kerosene_afdb9j'),
      'kerosene-leak': cloudinaryImage('v1784947310/kerosene-leak_njwcvb'),
      intern: cloudinaryImage('v1784947308/intern_tdpv7j'),
      wind: cloudinaryImage('v1784947293/wind_gjj6n7'),
      'ice-brakes': cloudinaryImage('v1784947306/ice-brakes_nopbfv'),
      'real-time': cloudinaryImage('v1784947313/real-time_h3hddc'),
    } as Partial<Record<string, string>>,
    /** Scenario card art (lobby) — `board-game-cafe/sky-team/scenarios`. */
    scenarios: {
      yul: cloudinaryImage('v1784951083/YUL-Montre%CC%81al-Trudeau_qdjqbp'),
      hnd: cloudinaryImage('v1784951083/HND-Haneda_kqtox4'),
      atl: cloudinaryImage('v1784951083/ATL-Hartsfield-Jackson_rtafiy'),
      osl: cloudinaryImage('v1784951083/OSL-Gardermoen_ld0dsr'),
      prg: cloudinaryImage('v1784951083/PRG-Va%CC%81clav-Havel_x4syna'),
      lhr: cloudinaryImage('v1784951083/LHR-Heathrow_cljyd6'),
      blq: cloudinaryImage('v1785039909/BLQ-Guglielmo-Marconi_pnjypy'),
    } as Record<string, string>,
    specialAbilities: {
      'working-together': cloudinaryImage('v1784945954/working-together_uxyjgo'),
      synchronisation: cloudinaryImage('v1784945954/synchronisation_ldnwuy'),
      mastery: cloudinaryImage('v1784945954/mastery_ydrfhs'),
      control: cloudinaryImage('v1784945955/control_etphwn'),
      anticipation: cloudinaryImage('v1784945954/anticipation_ukb7mx'),
      adaptation: cloudinaryImage('v1784945954/adaptation_hw7lbt'),
    },
    /** Fail-scenario cards — `board-game-cafe/sky-team/fail-scenarios`. */
    failScenarios: {
      axis_spin: cloudinaryImage('v1784961213/axis-spin_nrt8ur'),
      collision: cloudinaryImage('v1784961213/collision-sky_alei86'),
      overshoot: cloudinaryImage('v1784961217/overshoot_jhepms'),
      missing_mandatory: cloudinaryImage('v1784961219/missing-mandatory_fhvifi'),
      crash_before_airport: cloudinaryImage('v1784961221/crash_before_airport_hvs4mj'),
      brake_fail: cloudinaryImage('v1784961214/brake-fail_yytpvy'),
      /** No dedicated card — reuse airport collision art for failed final landing. */
      incomplete_landing: cloudinaryImage('v1784961221/collision-airport_j0ivjl'),
      kerosene_empty: cloudinaryImage('v1784961220/kerosene_empty_y4sdcq'),
      turn_constraint: cloudinaryImage('v1784961218/turn-constraint_qz1zxu'),
      intern_untrained: cloudinaryImage('v1784961215/intern_untrained_gus8b4'),
      ice_brakes_incomplete: cloudinaryImage('v1784961216/ice-brakes-incomplete_l5fuuz'),
    },
  },

  marrakech: {
    cover: cloudinaryImage('v1785316733/cover_jyoobs'),
    board: cloudinaryImage('v1785316076/board_tfalqb'),
    rugs: {
      'rug-1': cloudinaryImage('v1785316058/rug-1_orltsl'),
      'rug-2': cloudinaryImage('v1785316058/rug-2_jqb2ws'),
      'rug-3': cloudinaryImage('v1785316058/rug-3_fcegm5'),
      'rug-4': cloudinaryImage('v1785316058/rug-5_ayzthm'),
    } as Record<'rug-1' | 'rug-2' | 'rug-3' | 'rug-4', string>,
    coin1: cloudinaryImage('v1785316094/1_jhcitg'),
    coin5: cloudinaryImage('v1785316083/5_mkeuw9'),
  },
  surviveTheIsland: {
    cover: cloudinaryImage('v1787884270/cover_jdq1u5'),
    board: cloudinaryImage('v1787884510/board_jcqctb'),
    terrain: {
      beach: cloudinaryImage('v1787884668/beach_b0cb2s'),
      forest: cloudinaryImage('v1787884669/forest_fx36vk'),
      mountain: cloudinaryImage('v1787884669/mountain_d0zn1q'),
    },
    effects: {
      shark: cloudinaryImage('v1787884791/shark_vn8zwd'),
      kaiju: cloudinaryImage('v1787884790/kaiju_zdibxj'),
      raft: cloudinaryImage('v1787884791/raft_xaof9p'),
      whirlpool: cloudinaryImage('v1787884812/whirlpool_ysidqp'),
      volcano: cloudinaryImage('v1787884812/volcano_fvabh0'),
    },
    abilities: {
      paddle: cloudinaryImage('v1787884886/paddle_qbbssu'),
      dolphin: cloudinaryImage('v1787884885/dolphin_w47wdp'),
      dive: cloudinaryImage('v1787884884/dive_c3qhzz'),
      creatureDie: cloudinaryImage('v1787884883/creature-die_ieiuhe'),
      repellent: cloudinaryImage('v1787884888/repellent_tq3ufa'),
    },
    tokens: {
      adventurers: {
        blue: cloudinaryImage('v1787884971/adventurer-blue_oh2aaw'),
        red: cloudinaryImage('v1787884972/adventurer-red_jj8m2b'),
        purple: cloudinaryImage('v1787884973/adventurer-purple_oeagkq'),
        orange: cloudinaryImage('v1787884974/adventurer-orange_tu2k7q'),
        yellow: cloudinaryImage('v1787884976/adventurer-yellow_dt7f3a'),
      },
      raft: cloudinaryImage('v1787885007/raft_h8xtso'),
      kaiju: cloudinaryImage('v1787885044/kaiju_kf2wkm'),
      shark: cloudinaryImage('v1787885046/shark_uukdg5'),
      seaSerpent: cloudinaryImage('v1787885047/sea-serpent_b3miwq'),
    },
  },
  heyThatsMyFish: {
    cover: cloudinaryImage('v1789266382/cover_dmnrg9'),
    sea: cloudinaryImage('v1789263068/sea_v5p0he'),
    empty: cloudinaryImage('v1789263080/empty_pl9l4h'),
    tiles: {
      'grey-1': cloudinaryImage('v1789263079/grey-1_qiicw4'),
      'grey-2': cloudinaryImage('v1789263084/grey-2_rln2sx'),
      'grey-3': cloudinaryImage('v1789263084/grey-3_ptrokd'),
      'gold-1': cloudinaryImage('v1789263082/gold-1_bigb5z'),
      'gold-2': cloudinaryImage('v1789263081/gold-2_xdgqlx'),
      'gold-3': cloudinaryImage('v1789263083/gold-3_y1x9ks'),
      'red-1': cloudinaryImage('v1789263083/red-1_ifrty5'),
      'red-2': cloudinaryImage('v1789263081/red-2_l1z3dl'),
      'red-3': cloudinaryImage('v1789263080/red-3_lgtwty'),
    } as Record<
      'grey-1' | 'grey-2' | 'grey-3' | 'gold-1' | 'gold-2' | 'gold-3' | 'red-1' | 'red-2' | 'red-3',
      string
    >,
    penguins: {
      green: cloudinaryImage('v1789263086/penguin-green_ksc51t'),
      orange: cloudinaryImage('v1789263086/penguin-orange_acdptj'),
      purple: cloudinaryImage('v1789263087/penguin-purple_iti6eq'),
      yellow: cloudinaryImage('v1789263087/penguin-yellow_asjgke'),
    },
  },
  wavelength: {
    cover: cloudinaryImage('v1789789956/cover_lxllcw.webp'),
  },
  skull: {
    cover: cloudinaryImage('v1786463810/cover_cscorr'),
    center: cloudinaryImage('v1786463504/center-skull_hg6vid'),
    mats: {
      red: {
        front: cloudinaryImage('v1786463170/red-front_udgvaw'),
        back: cloudinaryImage('v1786463169/red-back_hjn6iz'),
      },
      purple: {
        front: cloudinaryImage('v1786463169/purple-front_zmcioz'),
        back: cloudinaryImage('v1786463168/purple-back_wxg7w9'),
      },
      orange: {
        front: cloudinaryImage('v1786463168/orange-front_unle32'),
        back: cloudinaryImage('v1786463167/orange-back_imhbil'),
      },
      green: {
        front: cloudinaryImage('v1786463167/green-front_mtzku7'),
        back: cloudinaryImage('v1786463167/green-back_upilne'),
      },
      brown: {
        front: cloudinaryImage('v1786463167/brown-front_ckyfrn'),
        back: cloudinaryImage('v1786463166/brown-back_jypa28'),
      },
      blue: {
        front: cloudinaryImage('v1786463167/blue-front_kuxmv8'),
        back: cloudinaryImage('v1786463166/blue-back_tzcfk2'),
      },
    },
    coasters: {
      red: {
        flower: cloudinaryImage('v1786463580/red-flower_k1iloq'),
        skull: cloudinaryImage('v1786463584/red-skull_bowvpc'),
        back: cloudinaryImage('v1786463583/red-back_j4igx9'),
      },
      purple: {
        flower: cloudinaryImage('v1786463585/purple-flower_offtny'),
        skull: cloudinaryImage('v1786463582/purple-skull_ffndsw'),
        back: cloudinaryImage('v1786463577/purple-back_kvbvtw'),
      },
      orange: {
        flower: cloudinaryImage('v1786463578/orange-flower_mnpwyi'),
        skull: cloudinaryImage('v1786463589/orange-skull_oded8y'),
        back: cloudinaryImage('v1786463579/orange-back_hfottg'),
      },
      green: {
        flower: cloudinaryImage('v1786463586/green-flower_oqrwae'),
        skull: cloudinaryImage('v1786463576/green-skull_gmyqlh'),
        back: cloudinaryImage('v1786463588/green-back_d4dqwj'),
      },
      brown: {
        flower: cloudinaryImage('v1786463575/brown-flower_gikbrm'),
        skull: cloudinaryImage('v1786463587/brown-skull_xwblvr'),
        back: cloudinaryImage('v1786463581/brown-back_htiyft'),
      },
      blue: {
        flower: cloudinaryImage('v1786463565/blue-flower_gbr3xm'),
        skull: cloudinaryImage('v1786463566/blue-skull_zhhjei'),
        back: cloudinaryImage('v1786463564/blue-back_t6dyud'),
      },
    },
  },
  sevenWondersDuel: {
    cover: cloudinaryImage('board-game-cafe/7-wonders-duel/cover'),
    /**
     * Portrait board (1072×3796) delivered horizontal via `a_-90`.
     * Pin version so overlay % in boardLayout stay valid.
     */
    board: cloudinaryImage('a_-90/v1797485796/board-game-cafe/7-wonders-duel/board'),
    backs: {
      'age-1': cloudinaryImage('board-game-cafe/7-wonders-duel/backs/age-1'),
      'age-2': cloudinaryImage('board-game-cafe/7-wonders-duel/backs/age-2'),
      'age-3': cloudinaryImage('board-game-cafe/7-wonders-duel/backs/age-3'),
      guild: cloudinaryImage('board-game-cafe/7-wonders-duel/backs/guild'),
      wonder: cloudinaryImage('board-game-cafe/7-wonders-duel/backs/wonder'),
      progress: cloudinaryImage('board-game-cafe/7-wonders-duel/backs/progress'),
    },
    wonders: {
      'the-appian-way': cloudinaryImage('board-game-cafe/7-wonders-duel/wonders/the-appian-way'),
      'circus-maximus': cloudinaryImage('board-game-cafe/7-wonders-duel/wonders/circus-maximus'),
      'the-colossus': cloudinaryImage('board-game-cafe/7-wonders-duel/wonders/the-colossus'),
      'the-great-library': cloudinaryImage(
        'board-game-cafe/7-wonders-duel/wonders/the-great-library',
      ),
      'the-great-lighthouse': cloudinaryImage(
        'board-game-cafe/7-wonders-duel/wonders/the-great-lighthouse',
      ),
      'the-hanging-gardens': cloudinaryImage(
        'board-game-cafe/7-wonders-duel/wonders/the-hanging-gardens',
      ),
      'the-mausoleum': cloudinaryImage('board-game-cafe/7-wonders-duel/wonders/the-mausoleum'),
      piraeus: cloudinaryImage('board-game-cafe/7-wonders-duel/wonders/piraeus'),
      'the-pyramids': cloudinaryImage('board-game-cafe/7-wonders-duel/wonders/the-pyramids'),
      'the-sphinx': cloudinaryImage('board-game-cafe/7-wonders-duel/wonders/the-sphinx'),
      'the-statue-of-zeus': cloudinaryImage(
        'board-game-cafe/7-wonders-duel/wonders/the-statue-of-zeus',
      ),
      'the-temple-of-artemis': cloudinaryImage(
        'board-game-cafe/7-wonders-duel/wonders/the-temple-of-artemis',
      ),
    },
    progress: {
      agriculture: cloudinaryImage('board-game-cafe/7-wonders-duel/progress/agriculture'),
      architecture: cloudinaryImage('board-game-cafe/7-wonders-duel/progress/architecture'),
      economy: cloudinaryImage('board-game-cafe/7-wonders-duel/progress/economy'),
      law: cloudinaryImage('board-game-cafe/7-wonders-duel/progress/law'),
      masonry: cloudinaryImage('board-game-cafe/7-wonders-duel/progress/masonry'),
      mathematics: cloudinaryImage('board-game-cafe/7-wonders-duel/progress/mathematics'),
      philosophy: cloudinaryImage('board-game-cafe/7-wonders-duel/progress/philosophy'),
      strategy: cloudinaryImage('board-game-cafe/7-wonders-duel/progress/strategy'),
      theology: cloudinaryImage('board-game-cafe/7-wonders-duel/progress/theology'),
      urbanism: cloudinaryImage('board-game-cafe/7-wonders-duel/progress/urbanism'),
    },
    cards: {
      'lumber-yard': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/lumber-yard'),
      'logging-camp': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/logging-camp'),
      'clay-pool': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/clay-pool'),
      'clay-pit': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/clay-pit'),
      quarry: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/quarry'),
      'stone-pit': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/stone-pit'),
      glassworks: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/glassworks'),
      press: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/press'),
      theater: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/theater'),
      altar: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/altar'),
      baths: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/baths'),
      apothecary: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/apothecary'),
      workshop: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/workshop'),
      scriptorium: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/scriptorium'),
      pharmacist: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/pharmacist'),
      tavern: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/tavern'),
      'stone-reserve': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/stone-reserve'),
      'clay-reserve': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/clay-reserve'),
      'wood-reserve': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/wood-reserve'),
      'guard-tower': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/guard-tower'),
      stable: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/stable'),
      garrison: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/garrison'),
      palisade: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/palisade'),
      sawmill: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/sawmill'),
      'shelf-quarry': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/shelf-quarry'),
      brickyard: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/brickyard'),
      glassblower: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/glassblower'),
      'drying-room': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/drying-room'),
      courthouse: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/courthouse'),
      statue: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/statue'),
      temple: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/temple'),
      rostrum: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/rostrum'),
      aqueduct: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/aqueduct'),
      library: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/library'),
      dispensary: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/dispensary'),
      school: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/school'),
      laboratory: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/laboratory'),
      forum: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/forum'),
      caravansery: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/caravansery'),
      'customs-house': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/customs-house'),
      brewery: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/brewery'),
      walls: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/walls'),
      'horse-breeders': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/horse-breeders'),
      barracks: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/barracks'),
      'archery-range': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/archery-range'),
      'parade-ground': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/parade-ground'),
      palace: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/palace'),
      'town-hall': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/town-hall'),
      obelisk: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/obelisk'),
      gardens: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/gardens'),
      pantheon: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/pantheon'),
      senate: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/senate'),
      academy: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/academy'),
      study: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/study'),
      university: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/university'),
      observatory: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/observatory'),
      'chamber-of-commerce': cloudinaryImage(
        'board-game-cafe/7-wonders-duel/cards/chamber-of-commerce',
      ),
      port: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/port'),
      armory: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/armory'),
      lighthouse: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/lighthouse'),
      arena: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/arena'),
      fortifications: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/fortifications'),
      'siege-workshop': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/siege-workshop'),
      circus: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/circus'),
      arsenal: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/arsenal'),
      pretorium: cloudinaryImage('board-game-cafe/7-wonders-duel/cards/pretorium'),
      'merchants-guild': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/merchants-guild'),
      'shipowners-guild': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/shipowners-guild'),
      'builders-guild': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/builders-guild'),
      'magistrates-guild': cloudinaryImage(
        'board-game-cafe/7-wonders-duel/cards/magistrates-guild',
      ),
      'scientists-guild': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/scientists-guild'),
      'moneylenders-guild': cloudinaryImage(
        'board-game-cafe/7-wonders-duel/cards/moneylenders-guild',
      ),
      'tacticians-guild': cloudinaryImage('board-game-cafe/7-wonders-duel/cards/tacticians-guild'),
    },
  },
  cantStop: {
    cover: cloudinaryImage('v1797497464/board-game-cafe/cant-stop/cover'),
    board: cloudinaryImage('v1797497364/board-game-cafe/cant-stop/board'),
  },
  quoridor: {
    cover: cloudinaryImage('v1797500529/board-game-cafe/quoridor/cover'),
  },
  /**
   * Lost Cities — `board-game-cafe/lost-cities/` (.webp). CSS stub + onError fallback.
   * Card aspect ≈ 452×704 (~0.642); pile art ≈ 525–551 × 732–756.
   */
  lostCities: (() => {
    const base = 'board-game-cafe/lost-cities';
    const face = (colour: string, n: number, version: string) =>
      cloudinaryImage(`${version}/${base}/cards/${colour}-${n}`);
    const wager = (colour: string, version: string) =>
      cloudinaryImage(`${version}/${base}/cards/${colour}-wager`);
    const pile = (colour: string, version: string) =>
      cloudinaryImage(`${version}/${base}/piles/${colour}`);
    return {
      cover: cloudinaryImage(`v1797517047/${base}/cover`),
      cardBack: cloudinaryImage(`v1797517074/${base}/cards/back`),
      faces: {
        yellow: {
          2: face('yellow', 2, 'v1797517046'),
          3: face('yellow', 3, 'v1797517047'),
          4: face('yellow', 4, 'v1797517046'),
          5: face('yellow', 5, 'v1797517049'),
          6: face('yellow', 6, 'v1797517048'),
          7: face('yellow', 7, 'v1797517049'),
          8: face('yellow', 8, 'v1797517049'),
          9: face('yellow', 9, 'v1797517050'),
          10: face('yellow', 10, 'v1797517050'),
        },
        blue: {
          2: face('blue', 2, 'v1797517051'),
          3: face('blue', 3, 'v1797517054'),
          4: face('blue', 4, 'v1797517052'),
          5: face('blue', 5, 'v1797517053'),
          6: face('blue', 6, 'v1797517054'),
          7: face('blue', 7, 'v1797517054'),
          8: face('blue', 8, 'v1797517054'),
          9: face('blue', 9, 'v1797517055'),
          10: face('blue', 10, 'v1797517056'),
        },
        purple: {
          2: face('purple', 2, 'v1797517057'),
          3: face('purple', 3, 'v1797517058'),
          4: face('purple', 4, 'v1797517057'),
          5: face('purple', 5, 'v1797517058'),
          6: face('purple', 6, 'v1797517059'),
          7: face('purple', 7, 'v1797517059'),
          8: face('purple', 8, 'v1797517059'),
          9: face('purple', 9, 'v1797517061'),
          10: face('purple', 10, 'v1797517061'),
        },
        green: {
          2: face('green', 2, 'v1797517061'),
          3: face('green', 3, 'v1797517061'),
          4: face('green', 4, 'v1797517062'),
          5: face('green', 5, 'v1797517064'),
          6: face('green', 6, 'v1797517065'),
          7: face('green', 7, 'v1797517064'),
          8: face('green', 8, 'v1797517064'),
          9: face('green', 9, 'v1797517064'),
          10: face('green', 10, 'v1797517067'),
        },
        orange: {
          2: face('orange', 2, 'v1797517069'),
          3: face('orange', 3, 'v1797517067'),
          4: face('orange', 4, 'v1797517067'),
          5: face('orange', 5, 'v1797517067'),
          6: face('orange', 6, 'v1797517069'),
          7: face('orange', 7, 'v1797517070'),
          8: face('orange', 8, 'v1797517071'),
          9: face('orange', 9, 'v1797517070'),
          10: face('orange', 10, 'v1797517070'),
        },
      } as Record<
        'yellow' | 'blue' | 'purple' | 'green' | 'orange',
        Record<2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10, string>
      >,
      wagers: {
        yellow: wager('yellow', 'v1797517051'),
        blue: wager('blue', 'v1797517056'),
        purple: wager('purple', 'v1797517061'),
        green: wager('green', 'v1797517066'),
        orange: wager('orange', 'v1797517072'),
      } as Record<'yellow' | 'blue' | 'purple' | 'green' | 'orange', string>,
      piles: {
        yellow: pile('yellow', 'v1797517073'),
        blue: pile('blue', 'v1797517072'),
        purple: pile('purple', 'v1797517072'),
        green: pile('green', 'v1797517073'),
        orange: pile('orange', 'v1797517077'),
      } as Record<'yellow' | 'blue' | 'purple' | 'green' | 'orange', string>,
    };
  })(),
  spots: (() => {
    const base = 'board-game-cafe/spots';
    const dogIds = [
      'spots-dog-01',
      'spots-dog-02',
      'spots-dog-03',
      'spots-dog-04',
      'spots-dog-05',
      'spots-dog-06',
      'spots-dog-07',
      'spots-dog-08',
      'spots-dog-09',
      'spots-dog-10',
      'spots-dog-11',
      'spots-dog-12',
      'spots-dog-13',
      'spots-dog-14',
      'spots-dog-15',
      'spots-dog-16',
      'spots-dog-17',
      'spots-dog-18',
      'spots-dog-19',
      'spots-dog-20',
      'spots-dog-21',
      'spots-dog-22',
      'spots-dog-23',
      'spots-dog-24',
      'spots-dog-25',
      'spots-dog-26',
      'spots-dog-27',
      'spots-dog-28',
      'spots-dog-29',
      'spots-dog-30',
      'spots-dog-31',
      'spots-dog-32',
    ] as const;
    const trickIds = [
      'howl',
      'roll-over',
      'walk',
      'run',
      'fetch',
      'beg',
      'dig',
      'retrieve',
      'track',
      'trot',
      'guard',
      'scavenge',
      'search',
      'hunt',
      'bolt',
      'dogpile',
      'chase',
      'sprint',
      'stay',
      'gobble',
      'play-dead',
      'chew',
    ] as const;
    const grey = Object.fromEntries(
      dogIds.map((id) => [id, cloudinaryImage(`${base}/dogs/${id}-grey`)]),
    ) as Record<(typeof dogIds)[number], string>;
    const blue = Object.fromEntries(
      dogIds.map((id) => [id, cloudinaryImage(`${base}/dogs/${id}-blue`)]),
    ) as Record<(typeof dogIds)[number], string>;
    const tricks = Object.fromEntries(
      trickIds.map((id) => [id, cloudinaryImage(`${base}/tricks/${id}`)]),
    ) as Record<(typeof trickIds)[number], string>;
    return {
      cover: cloudinaryImage(`${base}/cover`),
      /** Alias of yard-1 (legacy key). */
      yard: cloudinaryImage(`${base}/yard`),
      'yard-1': cloudinaryImage(`${base}/yard-1`),
      'yard-2': cloudinaryImage(`${base}/yard-2`),
      'yard-3': cloudinaryImage(`${base}/yard-3`),
      'yard-4': cloudinaryImage(`${base}/yard-4`),
      treat: cloudinaryImage(`${base}/treat`),
      dogs: { grey, blue },
      tricks,
    };
  })(),
  /**
   * Through the Desert — `board-game-cafe/through-the-desert/`.
   * Versioned public IDs from asset-map (Allplay 2024 art). CSS/SVG stubs + onError in UI.
   */
  throughTheDesert: (() => {
    const base = 'board-game-cafe/through-the-desert';
    const camels = ['yellow', 'green', 'red', 'teal', 'purple'] as const;
    const riders = ['blue', 'green', 'pink', 'cream', 'orange'] as const;
    const v = {
      cover: 1797521035,
      coverSquare: 1797521035,
      boardDay: 1797521035,
      boardNight: 1797521036,
      oasisPalm: 1797521035,
      majority: {
        yellow: 1797521035,
        green: 1797521037,
        red: 1797521038,
        teal: 1797521038,
        purple: 1797521038,
      },
      waterholes: {
        '1-day': 1797521039,
        '1-night': 1797521039,
        '2-day': 1797521040,
        '2-night': 1797521040,
        '3-day': 1797521040,
        '3-night': 1797521041,
      },
      camels: {
        yellow: 1797521041,
        green: 1797521042,
        red: 1797521043,
        teal: 1797521043,
        purple: 1797521043,
      },
      riders: {
        'yellow-blue': 1797521043,
        'yellow-green': 1797521044,
        'yellow-pink': 1797521044,
        'yellow-cream': 1797521045,
        'yellow-orange': 1797521045,
        'green-blue': 1797521045,
        'green-green': 1797521046,
        'green-pink': 1797521046,
        'green-cream': 1797521056,
        'green-orange': 1797521048,
        'red-blue': 1797521048,
        'red-green': 1797521049,
        'red-pink': 1797521049,
        'red-cream': 1797521049,
        'red-orange': 1797521050,
        'teal-blue': 1797521050,
        'teal-green': 1797521051,
        'teal-pink': 1797521052,
        'teal-cream': 1797521053,
        'teal-orange': 1797521053,
        'purple-blue': 1797521054,
        'purple-green': 1797521054,
        'purple-pink': 1797521055,
        'purple-cream': 1797521056,
        'purple-orange': 1797521056,
      },
    } as const;
    const img = (version: number, publicId: string) => cloudinaryImage(`v${version}/${publicId}`);
    const riderMap = Object.fromEntries(
      camels.map((camel) => [
        camel,
        Object.fromEntries(
          riders.map((rider) => {
            const key = `${camel}-${rider}` as keyof typeof v.riders;
            return [rider, img(v.riders[key], `${base}/riders/${camel}-${rider}`)];
          }),
        ),
      ]),
    ) as Record<(typeof camels)[number], Record<(typeof riders)[number], string>>;
    return {
      cover: img(v.cover, `${base}/cover`),
      coverSquare: img(v.coverSquare, `${base}/cover-square`),
      boardDay: img(v.boardDay, `${base}/board-day`),
      boardNight: img(v.boardNight, `${base}/board-night`),
      oasisPalm: img(v.oasisPalm, `${base}/oasis-palm`),
      majority: Object.fromEntries(
        camels.map((c) => [c, img(v.majority[c], `${base}/majority/${c}`)]),
      ) as Record<(typeof camels)[number], string>,
      camels: Object.fromEntries(
        camels.map((c) => [c, img(v.camels[c], `${base}/camels/${c}`)]),
      ) as Record<(typeof camels)[number], string>,
      riders: riderMap,
      waterholes: {
        day: {
          1: img(v.waterholes['1-day'], `${base}/waterholes/1-day`),
          2: img(v.waterholes['2-day'], `${base}/waterholes/2-day`),
          3: img(v.waterholes['3-day'], `${base}/waterholes/3-day`),
        },
        night: {
          1: img(v.waterholes['1-night'], `${base}/waterholes/1-night`),
          2: img(v.waterholes['2-night'], `${base}/waterholes/2-night`),
          3: img(v.waterholes['3-night'], `${base}/waterholes/3-night`),
        },
      } as Record<'day' | 'night', Record<1 | 2 | 3, string>>,
    };
  })(),
  /**
   * Kingdomino — cover via cloudinaryImage; gameplay art uses exact versioned URLs
   * from shared `KINGDOMINO_ASSET_URLS` / domino JSON.
   */
  kingdomino: {
    cover: cloudinaryImage('v1797578866/board-game-cafe/kingdomino/cover'),
    coverSquare: cloudinaryImage('v1797578866/board-game-cafe/kingdomino/cover-square'),
  },
  /**
   * Up or Down? — versioned cover / card-back / card-001…126.
   * Versions come from shared `UP_OR_DOWN_CARD_VERSIONS` (single source of truth).
   */
  upOrDown: (() => {
    const base = 'board-game-cafe/up-or-down';
    const cards: Record<number, string> = {};
    for (let n = 1; n <= 126; n += 1) {
      const padded = String(n).padStart(3, '0');
      const version = UP_OR_DOWN_CARD_VERSIONS[n];
      cards[n] = cloudinaryImage(`v${version}/${base}/cards/card-${padded}`);
    }
    return {
      cover: cloudinaryImage(`v${UP_OR_DOWN_COVER_VERSION}/${base}/cover`),
      cardBack: cloudinaryImage(`v${UP_OR_DOWN_CARD_BACK_VERSION}/${base}/card-back`),
      cards,
    };
  })(),
  saboteur: (() => {
    const base = SABOTEUR_CLOUD_FOLDER;
    const cardUrl = (artId: string) => {
      const version = SABOTEUR_CARD_VERSIONS[artId];
      if (!version) return '';
      const ext = artId === 'card-117' ? '' : '';
      void ext;
      return cloudinaryImage(`v${version}/${base}/cards/${artId}`);
    };
    const cards: Record<string, string> = {};
    for (const artId of Object.keys(SABOTEUR_CARD_VERSIONS)) {
      cards[artId] = cardUrl(artId);
    }
    return {
      cover: cloudinaryImage(`v${SABOTEUR_COVER_VERSION}/${base}/cover`),
      drawBack: cloudinaryImage(
        `v${SABOTEUR_DRAW_BACK_VERSION}/${base}/cards/${SABOTEUR_DRAW_BACK_ID}`,
      ),
      goalBack: cloudinaryImage(
        `v${SABOTEUR_GOAL_BACK_VERSION}/${base}/cards/${SABOTEUR_GOAL_BACK_ID}`,
      ),
      roleBack: cloudinaryImage(
        `v${SABOTEUR_ROLE_BACK_VERSION}/${base}/cards/${SABOTEUR_ROLE_BACK_ID}`,
      ),
      goldBack: cloudinaryImage(
        `v${SABOTEUR_GOLD_BACK_VERSION}/${base}/cards/${SABOTEUR_GOLD_BACK_ID}`,
      ),
      goldTokens: {
        1: cloudinaryImage(`v${SABOTEUR_GOLD_TOKEN_VERSIONS[1]}/${base}/gold-token-1`),
        2: cloudinaryImage(`v${SABOTEUR_GOLD_TOKEN_VERSIONS[2]}/${base}/gold-token-2`),
        5: cloudinaryImage(`v${SABOTEUR_GOLD_TOKEN_VERSIONS[5]}/${base}/gold-token-5`),
      },
      cards,
    };
  })(),
  /**
   * 13 Clues — versioned cover / card-back / token-13 / deduction-sheet and 30 card faces.
   * Versions come from shared `THIRTEEN_CLUES_*_VERSION` / `THIRTEEN_CLUES_CARD_VERSIONS`.
   */
  thirteenClues: (() => {
    const base = 'board-game-cafe/13-clues';
    const cards: Record<string, string> = {};
    for (const card of THIRTEEN_CLUES_ALL_CARDS) {
      const version = THIRTEEN_CLUES_CARD_VERSIONS[card.id];
      cards[card.id] = cloudinaryImage(`v${version}/${base}/cards/${card.id}`);
    }
    return {
      cover: cloudinaryImage(`v${THIRTEEN_CLUES_COVER_VERSION}/${base}/cover`),
      cardBack: cloudinaryImage(`v${THIRTEEN_CLUES_CARD_BACK_VERSION}/${base}/card-back`),
      token13: cloudinaryImage(`v${THIRTEEN_CLUES_TOKEN_VERSION}/${base}/token-13`),
      deductionSheet: cloudinaryImage(
        `v${THIRTEEN_CLUES_DEDUCTION_SHEET_VERSION}/${base}/deduction-sheet`,
      ),
      cards,
    };
  })(),
  /**
   * Sea Salt & Paper — cover / card-back / table-bg + all base, Extra Salt, Extra Pepper faces.
   */
  seaSaltAndPaper: (() => {
    const base = SEA_SALT_AND_PAPER_CLOUD_FOLDER;
    const cards: Record<string, string> = {};
    for (const def of [
      ...SSAP_BASE_CARD_DEFS,
      ...SSAP_EXTRA_SALT_CARD_DEFS,
      ...SSAP_EXTRA_PEPPER_CARD_DEFS,
    ]) {
      const version = SSAP_CARD_VERSIONS[def.artId] ?? def.cloudVersion;
      cards[def.artId] = cloudinaryImage(`v${version}/${base}/${def.folder}/${def.artId}`);
    }
    return {
      cover: cloudinaryImage(`v${SEA_SALT_AND_PAPER_COVER_VERSION}/${base}/cover`),
      cardBack: cloudinaryImage(`v${SEA_SALT_AND_PAPER_CARD_BACK_VERSION}/${base}/card-back`),
      tableBg: cloudinaryImage(`v${SEA_SALT_AND_PAPER_TABLE_BG_VERSION}/${base}/table-bg`),
      cards,
    };
  })(),
  /**
   * Carcassonne — cover + 72 unique tile faces + standing/farmer meeples.
   * Catalog/lobby use cover; SVG data-URL remains an onError fallback.
   */
  carcassonne: {
    cover: cloudinaryImage('v1798090409/board-game-cafe/carcassonne/cover'),
    tiles: {
      'city-adjacent-connected-01': cloudinaryImage(
        'v1798084335/board-game-cafe/carcassonne/tiles/city-adjacent-connected-01',
      ),
      'city-adjacent-connected-02': cloudinaryImage(
        'v1798084337/board-game-cafe/carcassonne/tiles/city-adjacent-connected-02',
      ),
      'city-adjacent-connected-03': cloudinaryImage(
        'v1798084340/board-game-cafe/carcassonne/tiles/city-adjacent-connected-03',
      ),
      'city-adjacent-connected-shield-01': cloudinaryImage(
        'v1798084342/board-game-cafe/carcassonne/tiles/city-adjacent-connected-shield-01',
      ),
      'city-adjacent-connected-shield-02': cloudinaryImage(
        'v1798084344/board-game-cafe/carcassonne/tiles/city-adjacent-connected-shield-02',
      ),
      'city-adjacent-separate-01': cloudinaryImage(
        'v1798084346/board-game-cafe/carcassonne/tiles/city-adjacent-separate-01',
      ),
      'city-adjacent-separate-02': cloudinaryImage(
        'v1798084349/board-game-cafe/carcassonne/tiles/city-adjacent-separate-02',
      ),
      'city-corner-curve-01': cloudinaryImage(
        'v1798084351/board-game-cafe/carcassonne/tiles/city-corner-curve-01',
      ),
      'city-corner-curve-02': cloudinaryImage(
        'v1798084353/board-game-cafe/carcassonne/tiles/city-corner-curve-02',
      ),
      'city-corner-curve-03': cloudinaryImage(
        'v1798084356/board-game-cafe/carcassonne/tiles/city-corner-curve-03',
      ),
      'city-corner-curve-shield-01': cloudinaryImage(
        'v1798084358/board-game-cafe/carcassonne/tiles/city-corner-curve-shield-01',
      ),
      'city-corner-curve-shield-02': cloudinaryImage(
        'v1798084360/board-game-cafe/carcassonne/tiles/city-corner-curve-shield-02',
      ),
      'city-curve-a-01': cloudinaryImage(
        'v1798084362/board-game-cafe/carcassonne/tiles/city-curve-a-01',
      ),
      'city-curve-a-02': cloudinaryImage(
        'v1798084364/board-game-cafe/carcassonne/tiles/city-curve-a-02',
      ),
      'city-curve-a-03': cloudinaryImage(
        'v1798084366/board-game-cafe/carcassonne/tiles/city-curve-a-03',
      ),
      'city-curve-b-01': cloudinaryImage(
        'v1798084369/board-game-cafe/carcassonne/tiles/city-curve-b-01',
      ),
      'city-curve-b-02': cloudinaryImage(
        'v1798084371/board-game-cafe/carcassonne/tiles/city-curve-b-02',
      ),
      'city-curve-b-03': cloudinaryImage(
        'v1798084373/board-game-cafe/carcassonne/tiles/city-curve-b-03',
      ),
      'city-four-sides-shield-01': cloudinaryImage(
        'v1798084376/board-game-cafe/carcassonne/tiles/city-four-sides-shield-01',
      ),
      'city-one-side-01': cloudinaryImage(
        'v1798084378/board-game-cafe/carcassonne/tiles/city-one-side-01',
      ),
      'city-one-side-02': cloudinaryImage(
        'v1798084380/board-game-cafe/carcassonne/tiles/city-one-side-02',
      ),
      'city-one-side-03': cloudinaryImage(
        'v1798084383/board-game-cafe/carcassonne/tiles/city-one-side-03',
      ),
      'city-one-side-04': cloudinaryImage(
        'v1798084385/board-game-cafe/carcassonne/tiles/city-one-side-04',
      ),
      'city-one-side-05': cloudinaryImage(
        'v1798084388/board-game-cafe/carcassonne/tiles/city-one-side-05',
      ),
      'city-opposite-connected-01': cloudinaryImage(
        'v1798084390/board-game-cafe/carcassonne/tiles/city-opposite-connected-01',
      ),
      'city-opposite-connected-shield-01': cloudinaryImage(
        'v1798084392/board-game-cafe/carcassonne/tiles/city-opposite-connected-shield-01',
      ),
      'city-opposite-connected-shield-02': cloudinaryImage(
        'v1798084395/board-game-cafe/carcassonne/tiles/city-opposite-connected-shield-02',
      ),
      'city-opposite-separate-01': cloudinaryImage(
        'v1798084397/board-game-cafe/carcassonne/tiles/city-opposite-separate-01',
      ),
      'city-opposite-separate-02': cloudinaryImage(
        'v1798084399/board-game-cafe/carcassonne/tiles/city-opposite-separate-02',
      ),
      'city-opposite-separate-03': cloudinaryImage(
        'v1798084401/board-game-cafe/carcassonne/tiles/city-opposite-separate-03',
      ),
      'city-parallel-road-01': cloudinaryImage(
        'v1798084403/board-game-cafe/carcassonne/tiles/city-parallel-road-01',
      ),
      'city-parallel-road-02': cloudinaryImage(
        'v1798084405/board-game-cafe/carcassonne/tiles/city-parallel-road-02',
      ),
      'city-parallel-road-03': cloudinaryImage(
        'v1798084407/board-game-cafe/carcassonne/tiles/city-parallel-road-03',
      ),
      'city-parallel-road-04': cloudinaryImage(
        'v1798084409/board-game-cafe/carcassonne/tiles/city-parallel-road-04',
      ),
      'city-three-sides-01': cloudinaryImage(
        'v1798084412/board-game-cafe/carcassonne/tiles/city-three-sides-01',
      ),
      'city-three-sides-02': cloudinaryImage(
        'v1798084414/board-game-cafe/carcassonne/tiles/city-three-sides-02',
      ),
      'city-three-sides-03': cloudinaryImage(
        'v1798084416/board-game-cafe/carcassonne/tiles/city-three-sides-03',
      ),
      'city-three-sides-road-01': cloudinaryImage(
        'v1798084418/board-game-cafe/carcassonne/tiles/city-three-sides-road-01',
      ),
      'city-three-sides-road-shield-01': cloudinaryImage(
        'v1798084420/board-game-cafe/carcassonne/tiles/city-three-sides-road-shield-01',
      ),
      'city-three-sides-road-shield-02': cloudinaryImage(
        'v1798084423/board-game-cafe/carcassonne/tiles/city-three-sides-road-shield-02',
      ),
      'city-three-sides-shield-01': cloudinaryImage(
        'v1798084425/board-game-cafe/carcassonne/tiles/city-three-sides-shield-01',
      ),
      'city-threeway-01': cloudinaryImage(
        'v1798084427/board-game-cafe/carcassonne/tiles/city-threeway-01',
      ),
      'city-threeway-02': cloudinaryImage(
        'v1798084430/board-game-cafe/carcassonne/tiles/city-threeway-02',
      ),
      'city-threeway-03': cloudinaryImage(
        'v1798084433/board-game-cafe/carcassonne/tiles/city-threeway-03',
      ),
      'cloister-field-01': cloudinaryImage(
        'v1798084435/board-game-cafe/carcassonne/tiles/cloister-field-01',
      ),
      'cloister-field-02': cloudinaryImage(
        'v1798084437/board-game-cafe/carcassonne/tiles/cloister-field-02',
      ),
      'cloister-field-03': cloudinaryImage(
        'v1798084439/board-game-cafe/carcassonne/tiles/cloister-field-03',
      ),
      'cloister-field-04': cloudinaryImage(
        'v1798084441/board-game-cafe/carcassonne/tiles/cloister-field-04',
      ),
      'cloister-road-01': cloudinaryImage(
        'v1798084444/board-game-cafe/carcassonne/tiles/cloister-road-01',
      ),
      'cloister-road-02': cloudinaryImage(
        'v1798084446/board-game-cafe/carcassonne/tiles/cloister-road-02',
      ),
      'road-cross-01': cloudinaryImage(
        'v1798084448/board-game-cafe/carcassonne/tiles/road-cross-01',
      ),
      'road-curve-01': cloudinaryImage(
        'v1798084451/board-game-cafe/carcassonne/tiles/road-curve-01',
      ),
      'road-curve-02': cloudinaryImage(
        'v1798084453/board-game-cafe/carcassonne/tiles/road-curve-02',
      ),
      'road-curve-03': cloudinaryImage(
        'v1798084455/board-game-cafe/carcassonne/tiles/road-curve-03',
      ),
      'road-curve-04': cloudinaryImage(
        'v1798084457/board-game-cafe/carcassonne/tiles/road-curve-04',
      ),
      'road-curve-05': cloudinaryImage(
        'v1798084460/board-game-cafe/carcassonne/tiles/road-curve-05',
      ),
      'road-curve-06': cloudinaryImage(
        'v1798084462/board-game-cafe/carcassonne/tiles/road-curve-06',
      ),
      'road-curve-07': cloudinaryImage(
        'v1798084464/board-game-cafe/carcassonne/tiles/road-curve-07',
      ),
      'road-curve-08': cloudinaryImage(
        'v1798084466/board-game-cafe/carcassonne/tiles/road-curve-08',
      ),
      'road-curve-09': cloudinaryImage(
        'v1798084468/board-game-cafe/carcassonne/tiles/road-curve-09',
      ),
      'road-straight-01': cloudinaryImage(
        'v1798084470/board-game-cafe/carcassonne/tiles/road-straight-01',
      ),
      'road-straight-02': cloudinaryImage(
        'v1798084472/board-game-cafe/carcassonne/tiles/road-straight-02',
      ),
      'road-straight-03': cloudinaryImage(
        'v1798084474/board-game-cafe/carcassonne/tiles/road-straight-03',
      ),
      'road-straight-04': cloudinaryImage(
        'v1798084477/board-game-cafe/carcassonne/tiles/road-straight-04',
      ),
      'road-straight-05': cloudinaryImage(
        'v1798084479/board-game-cafe/carcassonne/tiles/road-straight-05',
      ),
      'road-straight-06': cloudinaryImage(
        'v1798084481/board-game-cafe/carcassonne/tiles/road-straight-06',
      ),
      'road-straight-07': cloudinaryImage(
        'v1798084483/board-game-cafe/carcassonne/tiles/road-straight-07',
      ),
      'road-straight-08': cloudinaryImage(
        'v1798084485/board-game-cafe/carcassonne/tiles/road-straight-08',
      ),
      'road-threeway-01': cloudinaryImage(
        'v1798084487/board-game-cafe/carcassonne/tiles/road-threeway-01',
      ),
      'road-threeway-02': cloudinaryImage(
        'v1798084490/board-game-cafe/carcassonne/tiles/road-threeway-02',
      ),
      'road-threeway-03': cloudinaryImage(
        'v1798084492/board-game-cafe/carcassonne/tiles/road-threeway-03',
      ),
      'road-threeway-04': cloudinaryImage(
        'v1798084494/board-game-cafe/carcassonne/tiles/road-threeway-04',
      ),
    } as Record<string, string>,
    meeples: {
      yellow: {
        standing: cloudinaryImage('v1798084517/board-game-cafe/carcassonne/meeples/meeple-yellow'),
        farmer: cloudinaryImage('v1798084505/board-game-cafe/carcassonne/meeples/farmer-yellow'),
      },
      red: {
        standing: cloudinaryImage('v1798084515/board-game-cafe/carcassonne/meeples/meeple-red'),
        farmer: cloudinaryImage('v1798084503/board-game-cafe/carcassonne/meeples/farmer-red'),
      },
      green: {
        standing: cloudinaryImage('v1798084513/board-game-cafe/carcassonne/meeples/meeple-green'),
        farmer: cloudinaryImage('v1798084501/board-game-cafe/carcassonne/meeples/farmer-green'),
      },
      blue: {
        standing: cloudinaryImage('v1798084510/board-game-cafe/carcassonne/meeples/meeple-blue'),
        farmer: cloudinaryImage('v1798084499/board-game-cafe/carcassonne/meeples/farmer-blue'),
      },
      black: {
        standing: cloudinaryImage('v1798084508/board-game-cafe/carcassonne/meeples/meeple-black'),
        farmer: cloudinaryImage('v1798084497/board-game-cafe/carcassonne/meeples/farmer-black'),
      },
    },
  },

  goodcritters: (() => {
    const gcUrl = (ref: { version: string; publicId: string }) =>
      cloudinaryImage(`${ref.version}/${ref.publicId}`);
    const actionKinds = ['back', 'guard', 'rob', 'skim', 'vote-no', 'vote-yes'] as const;
    const action: Record<
      string,
      { back: string; guard: string; rob: string; skim: string; voteNo: string; voteYes: string }
    > = {};
    for (const critter of GOODCRITTERS_CRITTERS) {
      action[critter] = {
        back: gcUrl(GOODCRITTERS_CARD_ASSETS[`${critter}-back`]),
        guard: gcUrl(GOODCRITTERS_CARD_ASSETS[`${critter}-guard`]),
        rob: gcUrl(GOODCRITTERS_CARD_ASSETS[`${critter}-rob`]),
        skim: gcUrl(GOODCRITTERS_CARD_ASSETS[`${critter}-skim`]),
        voteNo: gcUrl(GOODCRITTERS_CARD_ASSETS[`${critter}-vote-no`]),
        voteYes: gcUrl(GOODCRITTERS_CARD_ASSETS[`${critter}-vote-yes`]),
      };
    }
    const lootTypes = ['cash', 'gems', 'jewelry', 'paintings', 'sculptures'] as const;
    const lootValues = [2000, 3000, 4000, 5000] as const;
    const loot: Record<string, string> = {};
    for (const t of lootTypes) {
      for (const v of lootValues) {
        const key = `loot-${t}-${v}` as keyof typeof GOODCRITTERS_CARD_ASSETS;
        loot[`${t}-${v}`] = gcUrl(GOODCRITTERS_CARD_ASSETS[key]);
      }
    }
    const voteToken: Record<string, { yes: string; no: string }> = {};
    for (const critter of GOODCRITTERS_CRITTERS) {
      voteToken[critter] = {
        yes: gcUrl(GOODCRITTERS_TOKEN_ASSETS[`vote-${critter}-yes`]),
        no: gcUrl(GOODCRITTERS_TOKEN_ASSETS[`vote-${critter}-no`]),
      };
    }
    const standee: Record<string, string> = {};
    for (const critter of GOODCRITTERS_CRITTERS) {
      standee[critter] = gcUrl(GOODCRITTERS_STANDEE_ASSETS[`standee-${critter}`]);
    }
    void actionKinds;
    void goodCrittersCloudinaryUrl;
    return {
      cover: gcUrl(GOODCRITTERS_COVER),
      lootBack: gcUrl(GOODCRITTERS_CARD_ASSETS['loot-back']),
      theFuzz: gcUrl(GOODCRITTERS_CARD_ASSETS['the-fuzz']),
      bribe1000: gcUrl(GOODCRITTERS_TOKEN_ASSETS['bribe-1000']),
      bossRing: gcUrl(GOODCRITTERS_TOKEN_ASSETS['boss-ring']),
      loot,
      action,
      voteToken,
      standee,
    };
  })(),
  /**
   * 6 nimmt! — cover / bullhead / card-back / table-bg + cards 001…104.
   * Versions from shared `SIX_NIMMT_CARD_VERSIONS`.
   */
  sixNimmt: (() => {
    const base = SIX_NIMMT_CLOUD_FOLDER;
    const cards: Record<number, string> = {};
    for (let n = 1; n <= SIX_NIMMT_FULL_DECK_MAX; n += 1) {
      const padded = String(n).padStart(3, '0');
      const version = SIX_NIMMT_CARD_VERSIONS[n];
      cards[n] = cloudinaryImage(`v${version}/${base}/cards/card-${padded}`);
    }
    return {
      cover: cloudinaryImage(`v${SIX_NIMMT_COVER_VERSION}/${base}/cover`),
      bullhead: cloudinaryImage(`v${SIX_NIMMT_BULLHEAD_VERSION}/${base}/bullhead`),
      cardBack: cloudinaryImage(`v${SIX_NIMMT_CARD_BACK_VERSION}/${base}/card-back`),
      tableBg: cloudinaryImage(`v${SIX_NIMMT_TABLE_BG_VERSION}/${base}/table-bg`),
      cards,
    };
  })(),

  /** Castle Combo — cover / scorepad / 78 cards + backs / tokens. */
  castleCombo: (() => {
    const base = CASTLE_COMBO_CLOUD_FOLDER;
    const cards: Record<string, string> = {};
    for (const def of CASTLE_COMBO_CARD_DEFS) {
      const version = CASTLE_COMBO_CARD_VERSIONS[def.id];
      cards[def.id] = cloudinaryImage(`v${version}/${base}/cards/${def.id}`);
    }
    cards['castle-back'] = cloudinaryImage(
      `v${CASTLE_COMBO_CARD_VERSIONS['castle-back']}/${base}/cards/castle-back`,
    );
    cards['village-back'] = cloudinaryImage(
      `v${CASTLE_COMBO_CARD_VERSIONS['village-back']}/${base}/cards/village-back`,
    );
    const tokens: Record<string, string> = {};
    for (const [id, version] of Object.entries(CASTLE_COMBO_TOKEN_VERSIONS)) {
      tokens[id] = cloudinaryImage(`v${version}/${base}/tokens/${id}`);
    }
    return {
      cover: cloudinaryImage(`v${CASTLE_COMBO_COVER_VERSION}/${base}/cover`),
      scorepad: cloudinaryImage(`v${CASTLE_COMBO_SCOREPAD_VERSION}/${base}/scorepad`),
      cards,
      tokens,
    };
  })(),

  /** Digging for Dinos — cover / tiles / backs / digits / tokens / badges / icons. */
  diggingForDinos: (() => {
    const base = DIGGING_FOR_DINOS_CLOUD_FOLDER;
    const tiles: Record<string, string> = {};
    for (const proto of dfdEraTilePrototypes()) {
      const version = DFD_TILE_VERSIONS[proto.artKey];
      if (version != null) {
        tiles[proto.artKey] = cloudinaryImage(`v${version}/${base}/tiles/${proto.artKey}`);
      }
    }
    const backs: Record<1 | 2 | 3, string> = {
      1: cloudinaryImage(`v${DFD_BACK_VERSIONS[1]}/${base}/backs/back-1`),
      2: cloudinaryImage(`v${DFD_BACK_VERSIONS[2]}/${base}/backs/back-2`),
      3: cloudinaryImage(`v${DFD_BACK_VERSIONS[3]}/${base}/backs/back-3`),
    };
    const digits: Record<number, string> = {};
    for (let d = 0; d <= 9; d += 1) {
      digits[d] = cloudinaryImage(`v${DFD_DIGIT_VERSIONS[d]!}/${base}/digits/digit-${d}`);
    }
    const tokens: Record<string, { ortho: string; diag: string }> = {};
    for (const color of DFD_PALEO_COLORS) {
      const v = DFD_TOKEN_VERSIONS[color];
      tokens[color] = {
        ortho: cloudinaryImage(`v${v.ortho}/${base}/tokens/token-${color}-ortho`),
        diag: cloudinaryImage(`v${v.diag}/${base}/tokens/token-${color}-diag`),
      };
    }
    const badges: Record<string, string> = {};
    for (const species of DFD_SPECIES_ORDER) {
      badges[species] = cloudinaryImage(
        `v${DFD_BADGE_VERSIONS[species]}/${base}/badges/badge-${species}`,
      );
    }
    const icons = {
      hat: cloudinaryImage(`v${DFD_ICON_VERSIONS.hat}/${base}/icons/icon-hat`),
      pickaxe: cloudinaryImage(`v${DFD_ICON_VERSIONS.pickaxe}/${base}/icons/icon-pickaxe`),
      compass: cloudinaryImage(`v${DFD_ICON_VERSIONS.compass}/${base}/icons/icon-compass`),
      trowel: cloudinaryImage(`v${DFD_ICON_VERSIONS.trowel}/${base}/icons/icon-trowel`),
    };
    return {
      cover: cloudinaryImage(`v${DIGGING_FOR_DINOS_COVER_VERSION}/${base}/cover`),
      tiles,
      backs,
      digits,
      tokens,
      badges,
      icons,
    };
  })(),

  solstis: (() => {
    const land: Record<string, string> = {};
    for (const [id, ref] of Object.entries(SOLSTIS_LAND_ASSETS)) {
      land[id] = cloudinaryImage(solstisAssetPath(ref));
    }
    const spirit: Record<string, string> = {};
    for (const [id, ref] of Object.entries(SOLSTIS_SPIRIT_ASSETS)) {
      spirit[id] = cloudinaryImage(solstisAssetPath(ref));
    }
    return {
      cover: cloudinaryImage(solstisAssetPath(SOLSTIS_COVER)),
      land,
      spirit,
      rainbow: cloudinaryImage(solstisAssetPath(SOLSTIS_RAINBOW_ASSET)),
      landBack: cloudinaryImage(solstisAssetPath(SOLSTIS_LAND_BACK_ASSET)),
      spiritBack: cloudinaryImage(solstisAssetPath(SOLSTIS_SPIRIT_BACK_ASSET)),
      spiritsReference: cloudinaryImage(solstisAssetPath(SOLSTIS_SPIRITS_REFERENCE_ASSET)),
    };
  })(),

  /** Splendor Duel — versioned Cloudinary assets (cards, backs, tokens, board, cover). */
  splendorDuel: (() => {
    const base = SPLENDOR_DUEL_CLOUD_FOLDER;
    const cards: Record<string, string> = {};
    for (const def of SD_CARD_DEFS) {
      const version = SD_CARD_VERSIONS[def.id] ?? 0;
      cards[def.id] = version ? cloudinaryImage(`v${version}/${base}/cards/${def.id}.webp`) : '';
    }
    for (const [key, version] of Object.entries(SD_CARD_BACK_VERSIONS)) {
      cards[key] = version ? cloudinaryImage(`v${version}/${base}/cards/${key}.webp`) : '';
    }
    const tokens: Record<string, string> = {};
    for (const color of SD_TOKEN_COLORS) {
      const file = SD_TOKEN_FILE_BY_COLOR[color];
      const version = SD_TOKEN_FILE_VERSIONS[file] ?? 0;
      tokens[color] = version ? cloudinaryImage(`v${version}/${base}/tokens/${file}.webp`) : '';
    }
    const misc: Record<string, string> = {};
    for (const [id, version] of Object.entries(SD_MISC_VERSIONS)) {
      misc[id] = version ? cloudinaryImage(`v${version}/${base}/tokens/${id}.webp`) : '';
    }
    return {
      cover: SPLENDOR_DUEL_COVER_VERSION
        ? cloudinaryImage(`v${SPLENDOR_DUEL_COVER_VERSION}/${base}/cover.webp`)
        : '',
      boardFront: SPLENDOR_DUEL_BOARD_FRONT_VERSION
        ? cloudinaryImage(`v${SPLENDOR_DUEL_BOARD_FRONT_VERSION}/${base}/board/board-front.webp`)
        : '',
      boardBack: SPLENDOR_DUEL_BOARD_BACK_VERSION
        ? cloudinaryImage(`v${SPLENDOR_DUEL_BOARD_BACK_VERSION}/${base}/board/board-back.webp`)
        : '',
      /** Alias for layout consumers that still read `.board`. */
      board: SPLENDOR_DUEL_BOARD_FRONT_VERSION
        ? cloudinaryImage(`v${SPLENDOR_DUEL_BOARD_FRONT_VERSION}/${base}/board/board-front.webp`)
        : '',
      cards,
      tokens,
      misc,
    };
  })(),

  /**
   * Break the Code — 40 game images from game-assets-for-dev.json.
   * Achievement cosmetics are intentionally omitted (follow-up).
   * CSS/SVG placeholders are onError fallbacks only (see art.ts).
   */
  breakTheCode: (() => {
    const base = BREAK_THE_CODE_CLOUD_FOLDER;
    const path = (version: number, relative: string) =>
      cloudinaryImage(`v${version}/${base}/${relative}`);
    const tiles: Record<string, string> = {};
    for (const [key, version] of Object.entries(BREAK_THE_CODE_TILE_VERSIONS)) {
      if (key === 'tile-back') continue;
      tiles[key] = path(version, `tiles/${key}`);
    }
    // Both physical green 5s share the same art key / URL.
    tiles['green-5'] = path(BREAK_THE_CODE_TILE_VERSIONS['green-5'], 'tiles/green-5');

    const guide: Record<string, string> = {};
    for (const [key, version] of Object.entries(BREAK_THE_CODE_GUIDE_VERSIONS)) {
      guide[key] = path(version, `guide/${key}`);
    }

    return {
      cover: path(BREAK_THE_CODE_COVER_VERSION, 'cover'),
      questionFront: path(BREAK_THE_CODE_QUESTION_FRONT_VERSION, 'questions/question-card-front'),
      questionBack: path(BREAK_THE_CODE_QUESTION_BACK_VERSION, 'questions/question-card-back'),
      tileBack: path(BREAK_THE_CODE_TILE_VERSIONS['tile-back'], 'tiles/tile-back'),
      screen: path(BREAK_THE_CODE_SCREEN_VERSION, 'screens/screen'),
      notepad: path(BREAK_THE_CODE_NOTEPAD_VERSION, 'notepad/notepad'),
      referenceGuide: path(BREAK_THE_CODE_REFERENCE_GUIDE_VERSION, 'reference/screen-layout-guide'),
      tiles,
      guide,
    };
  })(),

  /**
   * Dixit — cover / backs. Per-card faces live in shared `DIXIT_CARD_ASSETS`
   * (own version each); clients resolve via `games/dixit/art.ts`.
   */
  dixit: {
    cover: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798788427/dixit-cover.webp',
    baseBack: 'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798788427/dixit-back-card.webp',
    expansionBack:
      'https://res.cloudinary.com/dpkqjlk3g/image/upload/v1798788561/dixit-quest-back-card.webp',
    folder: 'board-game-cafe/dixit',
  },

  nmbr9: {
    cover: cloudinaryImage('v1798800374/nmbr-9-cover.webp'),
    baseBack: cloudinaryImage('v1798800347/nmbr-9-back-card.webp'),
    cards: {
      0: cloudinaryImage('v1798800345/nmbr-9-card-0.webp'),
      1: cloudinaryImage('v1798800345/nmbr-9-card-1.webp'),
      2: cloudinaryImage('v1798800345/nmbr-9-card-2.webp'),
      3: cloudinaryImage('v1798800345/nmbr-9-card-3.webp'),
      4: cloudinaryImage('v1798800345/nmbr-9-card-4.webp'),
      5: cloudinaryImage('v1798800345/nmbr-9-card-5.webp'),
      6: cloudinaryImage('v1798800345/nmbr-9-card-6.webp'),
      7: cloudinaryImage('v1798800345/nmbr-9-card-7.webp'),
      8: cloudinaryImage('v1798800347/nmbr-9-card-8.webp'),
      9: cloudinaryImage('v1798800347/nmbr-9-card-9.webp'),
    },
    tiles: {
      0: cloudinaryImage('v1798800347/nmbr-9-tile-0.png'),
      1: cloudinaryImage('v1798800347/nmbr-9-tile-1.png'),
      2: cloudinaryImage('v1798800348/nmbr-9-tile-2.png'),
      3: cloudinaryImage('v1798800347/nmbr-9-tile-3.png'),
      4: cloudinaryImage('v1798800348/nmbr-9-tile-4.png'),
      5: cloudinaryImage('v1798800349/nmbr-9-tile-5.png'),
      6: cloudinaryImage('v1798800349/nmbr-9-tile-6.png'),
      7: cloudinaryImage('v1798800349/nmbr-9-tile-7.png'),
      8: cloudinaryImage('v1798800349/nmbr-9-tile-8.png'),
      9: cloudinaryImage('v1798800349/nmbr-9-tile-9.png'),
    },
  },

  /** Secret Hitler — print-and-play assets (asset-map.json). */
  secretHitler: {
    cover: cloudinaryImage('v1798800962/secret-hitler-cover.webp'),
    boards: {
      liberal: cloudinaryImage('v1798800962/secret-hitler-board-liberal.webp'),
      fascist5to6: cloudinaryImage('v1798800962/secret-hitler-board-fascist-5-6.webp'),
      fascist7to8: cloudinaryImage('v1798800962/secret-hitler-board-fascist-7-8.webp'),
      electionMarker: cloudinaryImage('v1798800964/secret-hitler-election-marker.png'),
      drawPile: cloudinaryImage('v1798800965/secret-hitler-pile-draw.webp'),
      discardPile: cloudinaryImage('v1798800965/secret-hitler-pile-discard.webp'),
      logo: cloudinaryImage('v1798800964/secret-hitler-logo.webp'),
    },
    roles: {
      back: cloudinaryImage('v1798800969/secret-hitler-role-back.webp'),
      hitler: cloudinaryImage('v1798800969/secret-hitler-role-hitler.webp'),
      'secret-hitler-role-hitler': cloudinaryImage('v1798800969/secret-hitler-role-hitler.webp'),
      'secret-hitler-role-fascist-1': cloudinaryImage(
        'v1798800969/secret-hitler-role-fascist-1.webp',
      ),
      'secret-hitler-role-fascist-2': cloudinaryImage(
        'v1798800969/secret-hitler-role-fascist-2.webp',
      ),
      'secret-hitler-role-fascist-3': cloudinaryImage(
        'v1798800969/secret-hitler-role-fascist-3.webp',
      ),
      'secret-hitler-role-liberal-1': cloudinaryImage(
        'v1798800970/secret-hitler-role-liberal-1.webp',
      ),
      'secret-hitler-role-liberal-2': cloudinaryImage(
        'v1798800971/secret-hitler-role-liberal-2.webp',
      ),
      'secret-hitler-role-liberal-3': cloudinaryImage(
        'v1798800971/secret-hitler-role-liberal-3.webp',
      ),
      'secret-hitler-role-liberal-4': cloudinaryImage(
        'v1798800971/secret-hitler-role-liberal-4.webp',
      ),
      'secret-hitler-role-liberal-5': cloudinaryImage(
        'v1798800971/secret-hitler-role-liberal-5.webp',
      ),
      'secret-hitler-role-liberal-6': cloudinaryImage(
        'v1798800971/secret-hitler-role-liberal-6.webp',
      ),
    },
    party: {
      liberal: cloudinaryImage('v1798800964/secret-hitler-party-liberal.webp'),
      fascist: cloudinaryImage('v1798800964/secret-hitler-party-fascist.webp'),
      back: cloudinaryImage('v1798800964/secret-hitler-party-back.webp'),
    },
    ballots: {
      ja: cloudinaryImage('v1798800962/secret-hitler-ballot-ja.webp'),
      nein: cloudinaryImage('v1798800962/secret-hitler-ballot-nein.webp'),
      back: cloudinaryImage('v1798800962/secret-hitler-ballot-back.webp'),
    },
    policies: {
      liberal: cloudinaryImage('v1798800968/secret-hitler-policy-liberal.webp'),
      fascist: cloudinaryImage('v1798800967/secret-hitler-policy-fascist.webp'),
      back: cloudinaryImage('v1798800967/secret-hitler-policy-back.webp'),
    },
    placards: {
      president: cloudinaryImage('v1798800967/secret-hitler-placard-president.webp'),
      chancellor: cloudinaryImage('v1798800967/secret-hitler-placard-chancellor.webp'),
      previouslyElectedPresident: cloudinaryImage(
        'v1798800967/secret-hitler-placard-previously-elected-president.webp',
      ),
      previouslyElectedChancellor: cloudinaryImage(
        'v1798800966/secret-hitler-placard-previously-elected-chancellor.webp',
      ),
    },
  },

  /** Crypt — versioned top-level public ids (no folder prefix in delivery URL). */
  crypt: (() => {
    const v = (version: number, publicId: string) => cloudinaryImage(`v${version}/${publicId}`);
    const treasures: Record<string, string> = {};
    const types = ['idol', 'jewelry', 'pottery', 'manuscript', 'remains', 'tapestry'] as const;
    const treasureVersions: Record<string, number> = {
      'crypt-treasure-idol-1-1': 1798799870,
      'crypt-treasure-idol-1-2': 1798799871,
      'crypt-treasure-idol-2-1': 1798799871,
      'crypt-treasure-idol-2-2': 1798799871,
      'crypt-treasure-idol-3-1': 1798799871,
      'crypt-treasure-idol-3-2': 1798799871,
      'crypt-treasure-idol-4-1': 1798799872,
      'crypt-treasure-idol-4-2': 1798799873,
      'crypt-treasure-jewelry-1-1': 1798799873,
      'crypt-treasure-jewelry-1-2': 1798799873,
      'crypt-treasure-jewelry-2-1': 1798799873,
      'crypt-treasure-jewelry-2-2': 1798799873,
      'crypt-treasure-jewelry-3-1': 1798799874,
      'crypt-treasure-jewelry-3-2': 1798799873,
      'crypt-treasure-jewelry-4-1': 1798799874,
      'crypt-treasure-jewelry-4-2': 1798799875,
      'crypt-treasure-pottery-1-1': 1798799878,
      'crypt-treasure-pottery-1-2': 1798799877,
      'crypt-treasure-pottery-2-1': 1798799877,
      'crypt-treasure-pottery-2-2': 1798799878,
      'crypt-treasure-pottery-3-1': 1798799878,
      'crypt-treasure-pottery-3-2': 1798799878,
      'crypt-treasure-pottery-4-1': 1798799879,
      'crypt-treasure-pottery-4-2': 1798799879,
      'crypt-treasure-manuscript-1-1': 1798799875,
      'crypt-treasure-manuscript-1-2': 1798799875,
      'crypt-treasure-manuscript-2-1': 1798799875,
      'crypt-treasure-manuscript-2-2': 1798799875,
      'crypt-treasure-manuscript-3-1': 1798799876,
      'crypt-treasure-manuscript-3-2': 1798799876,
      'crypt-treasure-manuscript-4-1': 1798799876,
      'crypt-treasure-manuscript-4-2': 1798799877,
      'crypt-treasure-remains-1-1': 1798799879,
      'crypt-treasure-remains-1-2': 1798799880,
      'crypt-treasure-remains-2-1': 1798799880,
      'crypt-treasure-remains-2-2': 1798799880,
      'crypt-treasure-remains-3-1': 1798799881,
      'crypt-treasure-remains-3-2': 1798799880,
      'crypt-treasure-remains-4-1': 1798799881,
      'crypt-treasure-remains-4-2': 1798799881,
      'crypt-treasure-tapestry-1-1': 1798799882,
      'crypt-treasure-tapestry-1-2': 1798799883,
      'crypt-treasure-tapestry-2-1': 1798799882,
      'crypt-treasure-tapestry-2-2': 1798799883,
      'crypt-treasure-tapestry-3-1': 1798799883,
      'crypt-treasure-tapestry-3-2': 1798799883,
      'crypt-treasure-tapestry-4-1': 1798799884,
      'crypt-treasure-tapestry-4-2': 1798799884,
    };
    for (const [id, version] of Object.entries(treasureVersions)) {
      treasures[id] = v(version, id);
    }
    const backs: Record<string, string> = {};
    const backVersions: Record<(typeof types)[number], number> = {
      idol: 1798799862,
      jewelry: 1798799861,
      pottery: 1798799861,
      manuscript: 1798799861,
      remains: 1798799861,
      tapestry: 1798799861,
    };
    for (const type of types) {
      backs[type] = v(backVersions[type], `crypt-back-${type}`);
    }
    const collectors: Record<string, string> = {};
    const collectorVersions: Record<string, number> = {
      'crypt-collector-idol-a': 1798799861,
      'crypt-collector-tapestry-a': 1798799866,
      'crypt-collector-jewelry-a': 1798799863,
      'crypt-collector-manuscript-a': 1798799864,
      'crypt-collector-pottery-a': 1798799864,
      'crypt-collector-remains-a': 1798799864,
      'crypt-collector-jewelry-b': 1798799864,
      'crypt-collector-tapestry-b': 1798799866,
      'crypt-collector-idol-b': 1798799863,
      'crypt-collector-remains-b': 1798799866,
      'crypt-collector-pottery-b': 1798799864,
      'crypt-collector-manuscript-b': 1798799864,
    };
    for (const [id, version] of Object.entries(collectorVersions)) {
      collectors[id] = v(version, id);
    }
    return {
      cover: v(1798799866, 'crypt-cover'),
      treasures,
      backs,
      collectors,
      firstPlayer: v(1798799866, 'crypt-first-player'),
      lastPlayer: v(1798799867, 'crypt-last-player'),
      torchLit: v(1798799869, 'crypt-torch-lit'),
      torchUnlit: v(1798799869, 'crypt-torch-unlit'),
      tokens: {
        black: cloudinaryImage('v1798799868/crypt-token-black.png'),
        blue: cloudinaryImage('v1798799868/crypt-token-blue.png'),
        white: cloudinaryImage('v1798799869/crypt-token-white.png'),
        red: cloudinaryImage('v1798799869/crypt-token-red.png'),
        sheet: v(1798799868, 'crypt-token-sheet'),
      },
    };
  })(),
} as const;

export function csFilesRoleCardUrl(
  role: 'forensic' | 'murderer' | 'investigator' | 'accomplice' | 'witness',
): string {
  return imageMap.csFiles.roles[role];
}
