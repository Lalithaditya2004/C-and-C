import { Check, Coins, Diamond, Footprints, Heart, Palette, Play, Sparkles, Target } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { NoticeModal } from '@/components/notice-modal';
import { ResourceBar } from '@/components/resource-bar';
import { ScreenShell } from '@/components/screen-shell';
import { SectionHeading } from '@/components/section-heading';
import {
  hintProducts,
  markerCatalog,
  DIAMOND_AD_REWARD,
  DIAMOND_ADS_REQUIRED,
  themeCatalog,
  tilePaletteCatalog,
  type HintKind,
} from '@/data/shop-catalog';
import { useGameState } from '@/state/game-state';
import { colors, fonts } from '@/theme';
import { adUnits } from '@/ads/ad-units';
import { NativeAdCard } from '@/ads/native-ad-card';
import { useRewardedAction } from '@/ads/use-rewarded-action';

type ShopNotice = { kind: 'coins' | 'diamonds' | 'heart' | 'hint'; title: string; body: string } | null;
type CatalogTab = 'markers' | 'themes' | 'palettes';

export function ShopScreen() {
  const { progress, dispatch } = useGameState();
  const [notice, setNotice] = useState<ShopNotice>(null);
  const [catalogTab, setCatalogTab] = useState<CatalogTab>('markers');
  const [catalogRenderLimit, setCatalogRenderLimit] = useState(12);
  const ownedMarkers = useMemo(() => new Set(progress.ownedMarkers), [progress.ownedMarkers]);
  const ownedThemes = useMemo(() => new Set(progress.ownedThemes), [progress.ownedThemes]);
  const ownedTilePalettes = useMemo(() => new Set(progress.ownedTilePalettes), [progress.ownedTilePalettes]);
  const [pendingHint, setPendingHint] = useState<HintKind>('survey');

  useEffect(() => {
    const total = catalogTab === 'markers' ? markerCatalog.length : catalogTab === 'themes' ? themeCatalog.length : tilePaletteCatalog.length;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const addBatch = () => {
      setCatalogRenderLimit((current) => {
        const next = Math.min(total, current + 6);
        if (next < total) timer = setTimeout(addBatch, 90);
        return next;
      });
    };
    timer = setTimeout(addBatch, 320);
    return () => { if (timer) clearTimeout(timer); };
  }, [catalogTab]);

  const selectCatalogTab = (tab: CatalogTab) => {
    if (tab === catalogTab) return;
    setCatalogRenderLimit(12);
    setCatalogTab(tab);
  };

  const watchDiamondAd = () => {
    const completesStreak = progress.adProgress === DIAMOND_ADS_REQUIRED - 1;
    dispatch({ type: 'watch-diamond-ad' });
    setNotice({
      kind: 'diamonds',
      title: completesStreak ? `${DIAMOND_AD_REWARD} diamonds earned!` : 'Ad complete',
      body: completesStreak ? `Your ${DIAMOND_ADS_REQUIRED}-ad streak is complete. Spend diamonds on hint bundles.` : `${progress.adProgress + 1} of ${DIAMOND_ADS_REQUIRED} ads complete. Finish the streak to earn ${DIAMOND_AD_REWARD} diamonds.`,
    });
  };

  const watchHeartAd = () => {
    if (progress.hearts >= 10) {
      setNotice({ kind: 'heart', title: 'Hearts already full', body: 'Start an expedition before claiming another heart.' });
      return;
    }
    dispatch({ type: 'watch-heart-ad', now: Date.now() });
    setNotice({ kind: 'heart', title: '1 heart restored!', body: 'Your expedition supply increased by one heart.' });
  };

  const watchHintAd = (hint: HintKind) => {
    dispatch({ type: 'watch-hint-ad', hint });
    setNotice({ kind: 'hint', title: `${hintProducts[hint].name} added`, body: 'One hint has been added to your field kit.' });
  };
  const diamondAd = useRewardedAction(adUnits.diamonds, watchDiamondAd);
  const heartAd = useRewardedAction(adUnits.hearts, watchHeartAd);
  const hintAd = useRewardedAction(adUnits.coins, () => watchHintAd(pendingHint));

  const buyHints = (hint: HintKind, currency: 'coins' | 'diamonds') => {
    const bundle = currency === 'coins' ? hintProducts[hint].coinBundle : hintProducts[hint].diamondBundle;
    if (progress[currency] < bundle.price) {
      setNotice({
        kind: currency,
        title: `Not enough ${currency}`,
        body: currency === 'coins' ? 'Complete levels or tap the coin counter to earn small ad bonuses.' : `Complete a ${DIAMOND_ADS_REQUIRED}-ad diamond streak above, then try again.`,
      });
      return;
    }
    dispatch({ type: 'buy-hints', hint, currency, price: bundle.price, quantity: bundle.quantity });
    setNotice({ kind: 'hint', title: `${bundle.quantity} hints added`, body: `${hintProducts[hint].name} is ready in your field kit.` });
  };

  const chooseMarker = (marker: (typeof markerCatalog)[number]) => {
    if (progress.ownedMarkers.includes(marker.id)) {
      dispatch({ type: 'select-marker', marker: marker.id });
      return;
    }
    if (progress.coins < marker.price) {
      setNotice({ kind: 'coins', title: 'Not enough coins', body: 'Complete more levels or tap the coin counter for a rewarded-ad bonus.' });
      return;
    }
    dispatch({ type: 'buy-marker', marker: marker.id, price: marker.price });
  };

  const chooseTheme = (theme: (typeof themeCatalog)[number]) => {
    if (progress.ownedThemes.includes(theme.id)) {
      dispatch({ type: 'select-theme', theme: theme.id });
      return;
    }
    if (progress.coins < theme.price) {
      setNotice({ kind: 'coins', title: 'Not enough coins', body: 'Complete more levels or tap the coin counter for a rewarded-ad bonus.' });
      return;
    }
    dispatch({ type: 'buy-theme', theme: theme.id, price: theme.price });
  };

  const chooseTilePalette = (palette: (typeof tilePaletteCatalog)[number]) => {
    if (progress.ownedTilePalettes.includes(palette.id)) {
      dispatch({ type: 'select-tile-palette', palette: palette.id });
      return;
    }
    if (progress.coins < palette.price) {
      setNotice({ kind: 'coins', title: 'Not enough coins', body: 'Complete more levels or tap the coin counter for a rewarded-ad bonus.' });
      return;
    }
    dispatch({ type: 'buy-tile-palette', palette: palette.id, price: palette.price });
  };

  return (
    <ScreenShell>
      <ResourceBar />
      <SectionHeading eyebrow="SUPPLIES" title="Trail camp" body="Build a field kit, then collect rare markers, full app themes, and gameplay tile palettes." />

      <View style={styles.rewardGrid}>
        <RewardCard
          Icon={Diamond}
          tint={colors.diamond}
          background="#E8F6FD"
          eyebrow={`${DIAMOND_ADS_REQUIRED}-AD STREAK`}
          title={`Earn ${DIAMOND_AD_REWARD} diamonds`}
          body="Diamonds unlock larger hint bundles."
          progress={progress.adProgress}
          onPress={diamondAd.showAd}
          accessibilityLabel="Watch one rewarded ad toward five diamonds"
        />
        <RewardCard
          Icon={Heart}
          tint={colors.heart}
          background="#FFF0F3"
          eyebrow="ONE AD"
          title="Earn 1 heart"
          body={`${progress.hearts}/10 hearts · instant refill`}
          onPress={heartAd.showAd}
          accessibilityLabel="Watch one rewarded ad for one heart"
        />
      </View>

      <View style={styles.sectionHeading}>
        <Text style={styles.shopKicker}>NAVIGATION TOOLS</Text>
        <Text style={styles.shopTitle}>Choose the help you need</Text>
      </View>

      <HintSupplyCard kind="survey" count={progress.surveyHints} onWatchAd={() => { setPendingHint('survey'); hintAd.showAd(); }} onBuy={buyHints} />
      <HintSupplyCard kind="trail" count={progress.trailHints} onWatchAd={() => { setPendingHint('trail'); hintAd.showAd(); }} onBuy={buyHints} />

      <NativeAdCard unitId={adUnits.suppliesNative} />

      <View style={styles.shopTitleRow}>
        <View><Text style={styles.shopKicker}>CARTOGRAPHER COLLECTION</Text><Text style={styles.shopTitle}>Make the map yours</Text></View>
        <View style={styles.coinPill}><Coins size={14} color={colors.coin} /><Text style={styles.coinValue}>{progress.coins}</Text></View>
      </View>

      <View style={styles.catalogTabs}>
        <CatalogButton active={catalogTab === 'markers'} label={`MARKERS · ${markerCatalog.length}`} onPress={() => selectCatalogTab('markers')} />
        <CatalogButton active={catalogTab === 'themes'} label={`THEMES · ${themeCatalog.length}`} onPress={() => selectCatalogTab('themes')} />
        <CatalogButton active={catalogTab === 'palettes'} label={`PALETTES · ${tilePaletteCatalog.length}`} onPress={() => selectCatalogTab('palettes')} />
      </View>

      {catalogTab === 'markers' ? (
        <View style={styles.markerGrid}>
          {markerCatalog.slice(0, catalogRenderLimit).map((marker) => <MarkerCard key={marker.id} marker={marker} owned={ownedMarkers.has(marker.id)} selected={progress.selectedMarker === marker.id} onPress={() => chooseMarker(marker)} />)}
        </View>
      ) : catalogTab === 'themes' ? (
        <View style={styles.paletteList}>
          {themeCatalog.slice(0, catalogRenderLimit).map((theme) => <ThemeCard key={theme.id} theme={theme} owned={ownedThemes.has(theme.id)} selected={progress.selectedTheme === theme.id} onPress={() => chooseTheme(theme)} />)}
        </View>
      ) : (
        <View style={styles.paletteList}>
          {tilePaletteCatalog.slice(0, catalogRenderLimit).map((palette) => <TilePaletteCard key={palette.id} palette={palette} owned={ownedTilePalettes.has(palette.id)} selected={progress.selectedTilePalette === palette.id} onPress={() => chooseTilePalette(palette)} />)}
        </View>
      )}

      <NoticeModal
        visible={notice !== null}
        eyebrow={notice?.kind === 'heart' ? 'HEART SUPPLY' : notice?.kind === 'hint' ? 'FIELD KIT' : 'EXPEDITION CURRENCY'}
        title={notice?.title ?? ''}
        body={notice?.body ?? ''}
        icon={notice?.kind === 'heart' ? <Heart size={28} color={colors.heart} fill={colors.heart} /> : notice?.kind === 'diamonds' ? <Diamond size={28} color={colors.diamond} /> : notice?.kind === 'hint' ? <Sparkles size={28} color={colors.purple} /> : <Coins size={28} color={colors.coin} />}
        iconBackground={notice?.kind === 'heart' ? '#FFE4E6' : notice?.kind === 'diamonds' ? '#E0F2FE' : notice?.kind === 'hint' ? '#EDE9FE' : '#FEF3C7'}
        primary={{ label: 'GOT IT', onPress: () => setNotice(null) }}
        onRequestClose={() => setNotice(null)}
      />
    </ScreenShell>
  );
}

function RewardCard({ Icon, tint, background, eyebrow, title, body, progress, onPress, accessibilityLabel }: { Icon: typeof Diamond; tint: string; background: string; eyebrow: string; title: string; body: string; progress?: number; onPress: () => void; accessibilityLabel: string }) {
  return (
    <View style={[styles.rewardCard, { backgroundColor: background }]}>
      <View style={[styles.rewardIcon, { backgroundColor: `${tint}18` }]}><Icon color={tint} fill={Icon === Heart ? tint : 'transparent'} size={23} /></View>
      <Text style={[styles.rewardEyebrow, { color: tint }]}>{eyebrow}</Text>
      <Text style={styles.rewardTitle}>{title}</Text>
      <Text style={styles.rewardBody}>{body}</Text>
      {progress !== undefined ? <View style={styles.adDots}>{Array.from({ length: DIAMOND_ADS_REQUIRED }, (_, index) => <View key={index} style={[styles.adDot, index < progress && { backgroundColor: tint }]} />)}</View> : null}
      <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [styles.rewardButton, { backgroundColor: tint }, pressed && styles.pressed]}><Play size={15} color={colors.white} fill={colors.white} /><Text style={styles.rewardButtonText}>WATCH</Text></Pressable>
    </View>
  );
}

function HintSupplyCard({ kind, count, onWatchAd, onBuy }: { kind: HintKind; count: number; onWatchAd: () => void; onBuy: (kind: HintKind, currency: 'coins' | 'diamonds') => void }) {
  const product = hintProducts[kind];
  const Icon = kind === 'survey' ? Target : Footprints;
  const tint = kind === 'survey' ? colors.gold : colors.purple;
  return (
    <View style={styles.hintCard}>
      <View style={styles.hintHeader}>
        <View style={[styles.hintIcon, { backgroundColor: `${tint}16` }]}><Icon size={24} color={tint} /></View>
        <View style={styles.hintCopy}><Text style={styles.hintName}>{product.name}</Text><Text style={styles.hintBody}>{product.body}</Text></View>
        <View style={[styles.inventoryPill, { backgroundColor: `${tint}16` }]}><Text style={[styles.inventoryNumber, { color: tint }]}>{count}</Text><Text style={[styles.inventoryText, { color: tint }]}>READY</Text></View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Watch an ad for one ${product.name}`} onPress={onWatchAd} style={({ pressed }) => [styles.hintAdButton, { backgroundColor: tint }, pressed && styles.pressed]}>
        <View style={styles.hintAdIcon}><Play size={15} color={tint} fill={tint} /></View>
        <View style={styles.hintAdCopy}><Text style={styles.hintAdTitle}>Watch one ad</Text><Text style={styles.hintAdBody}>Instantly add one to your field kit</Text></View>
        <View style={styles.hintRewardPill}><Text style={[styles.hintRewardText, { color: tint }]}>+1</Text></View>
      </Pressable>
      <View style={styles.hintPurchaseRow}>
        <HintPurchaseButton eyebrow="COIN BUNDLE" value={`${product.coinBundle.price} coins`} reward={`+${product.coinBundle.quantity} hints`} Icon={Coins} tint={colors.coin} onPress={() => onBuy(kind, 'coins')} />
        <HintPurchaseButton eyebrow="DIAMOND BUNDLE" value={`${product.diamondBundle.price} diamond${product.diamondBundle.price === 1 ? '' : 's'}`} reward={`+${product.diamondBundle.quantity} hints`} Icon={Diamond} tint={colors.diamond} onPress={() => onBuy(kind, 'diamonds')} />
      </View>
    </View>
  );
}

function HintPurchaseButton({ eyebrow, value, reward, Icon, tint, onPress }: { eyebrow: string; value: string; reward: string; Icon: typeof Coins; tint: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${eyebrow}, ${value}, receive ${reward}`} onPress={onPress} style={({ pressed }) => [styles.hintPurchase, pressed && styles.pressed]}>
      <View style={[styles.purchaseIcon, { backgroundColor: `${tint}14` }]}><Icon size={17} color={tint} /></View>
      <Text style={[styles.purchaseEyebrow, { color: tint }]}>{eyebrow}</Text>
      <Text style={styles.purchaseValue}>{value}</Text>
      <Text style={styles.purchaseReward}>{reward}</Text>
    </Pressable>
  );
}

function CatalogButton({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.catalogTab, active && styles.catalogTabActive]}><Text style={[styles.catalogTabText, active && styles.catalogTabTextActive]}>{label}</Text></Pressable>;
}

function MarkerCard({ marker, owned, selected, onPress }: { marker: (typeof markerCatalog)[number]; owned: boolean; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.markerCard, selected && styles.selected, pressed && styles.pressed]}>
      <View style={[styles.markerPreview, { backgroundColor: marker.glow }]}>
        <View style={[styles.markerShape, { borderColor: marker.color, boxShadow: `0 7px 18px ${marker.color}40` }]} />
        <Sparkles size={14} color={marker.color} style={styles.sparkle} />
        {selected ? <View style={styles.check}><Check size={13} color={colors.white} strokeWidth={3} /></View> : null}
      </View>
      <Text style={styles.markerName}>{marker.name}</Text>
      <Text style={styles.markerBody}>{marker.body}</Text>
      <Price owned={owned} selected={selected} price={marker.price} />
    </Pressable>
  );
}

function ThemeCard({ theme, owned, selected, onPress }: { theme: (typeof themeCatalog)[number]; owned: boolean; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.paletteCard, selected && styles.selected, pressed && styles.pressed]}>
      <View style={[styles.themePreview, { backgroundColor: theme.background }]}>{theme.hero.map((color) => <View key={color} style={[styles.themeSwatch, { backgroundColor: color }]} />)}{selected ? <View style={styles.paletteCheck}><Check size={13} color={colors.white} strokeWidth={3} /></View> : null}</View>
      <View style={styles.paletteCopy}><Text style={styles.markerName}>{theme.name}</Text><Text style={styles.markerBody}>{theme.body}</Text><Price owned={owned} selected={selected} price={theme.price} /></View>
      <Sparkles size={18} color={theme.primary} />
    </Pressable>
  );
}

function TilePaletteCard({ palette, owned, selected, onPress }: { palette: (typeof tilePaletteCatalog)[number]; owned: boolean; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.paletteCard, selected && styles.selected, pressed && styles.pressed]}>
      <View style={styles.palettePreview}>{palette.colors.map((color, index) => <View key={color} style={[styles.paletteSwatch, { height: `${52 + index * 10}%`, backgroundColor: color }]} />)}{selected ? <View style={styles.paletteCheck}><Check size={13} color={colors.white} strokeWidth={3} /></View> : null}</View>
      <View style={styles.paletteCopy}><Text style={styles.markerName}>{palette.name}</Text><Text style={styles.markerBody}>{palette.body}</Text><Price owned={owned} selected={selected} price={palette.price} /></View>
      <Palette size={18} color={palette.colors[2]} />
    </Pressable>
  );
}

function Price({ owned, selected, price }: { owned: boolean; selected: boolean; price: number }) {
  return <View style={styles.priceRow}>{owned ? <Text style={styles.owned}>{selected ? 'EQUIPPED' : 'OWNED'}</Text> : <><Coins size={11} color={colors.coin} /><Text style={styles.price}>{price}</Text></>}</View>;
}

const styles = StyleSheet.create({
  rewardGrid: { flexDirection: 'row', gap: 10 },
  rewardCard: { flex: 1, minHeight: 205, padding: 14, borderRadius: 25, borderCurve: 'continuous', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
  rewardIcon: { width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  rewardEyebrow: { fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1.1, paddingTop: 10 },
  rewardTitle: { color: colors.ink, fontFamily: fonts.bold, fontSize: 14, paddingTop: 3 },
  rewardBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 8, lineHeight: 11, paddingTop: 3, minHeight: 26 },
  adDots: { flexDirection: 'row', gap: 3, paddingTop: 8 },
  adDot: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#D8DEE7' },
  rewardButton: { minHeight: 35, marginTop: 10, borderRadius: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  rewardButtonText: { color: colors.white, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 1 },
  sectionHeading: { gap: 2 },
  shopTitleRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  shopKicker: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 1.2 },
  shopTitle: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 20, paddingTop: 2 },
  hintCard: { padding: 15, gap: 12, borderRadius: 26, borderCurve: 'continuous', backgroundColor: 'rgba(255,255,255,0.88)', borderWidth: 1, borderColor: colors.white, boxShadow: '0 10px 28px rgba(31,41,55,0.07)' },
  hintHeader: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 11 },
  hintIcon: { width: 48, height: 48, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  hintCopy: { flex: 1 },
  hintName: { flex: 1, color: colors.ink, fontFamily: fonts.bold, fontSize: 14 },
  hintBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 9, lineHeight: 13, paddingTop: 4 },
  inventoryPill: { minWidth: 48, minHeight: 48, paddingHorizontal: 8, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  inventoryNumber: { fontFamily: fonts.bold, fontSize: 16, fontVariant: ['tabular-nums'] },
  inventoryText: { fontFamily: fonts.bold, fontSize: 6, letterSpacing: 0.8 },
  hintAdButton: { minHeight: 54, paddingHorizontal: 10, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 10 },
  hintAdIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  hintAdCopy: { flex: 1 },
  hintAdTitle: { color: colors.white, fontFamily: fonts.bold, fontSize: 11 },
  hintAdBody: { color: 'rgba(255,255,255,0.78)', fontFamily: fonts.medium, fontSize: 7, paddingTop: 2 },
  hintRewardPill: { minWidth: 42, height: 30, paddingHorizontal: 9, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  hintRewardText: { fontFamily: fonts.bold, fontSize: 11 },
  hintPurchaseRow: { flexDirection: 'row', gap: 9 },
  hintPurchase: { flex: 1, minHeight: 92, padding: 11, borderRadius: 18, borderCurve: 'continuous', backgroundColor: '#F5F6F8', borderWidth: 1, borderColor: '#E5E7EB' },
  purchaseIcon: { width: 31, height: 31, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  purchaseEyebrow: { fontFamily: fonts.bold, fontSize: 6, letterSpacing: 0.8, paddingTop: 8 },
  purchaseValue: { color: colors.ink, fontFamily: fonts.bold, fontSize: 11, paddingTop: 2 },
  purchaseReward: { color: colors.muted, fontFamily: fonts.medium, fontSize: 8, paddingTop: 2 },
  demoNote: { color: colors.faint, fontFamily: fonts.medium, fontSize: 8, textAlign: 'center' },
  coinPill: { height: 32, borderRadius: 16, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.white },
  coinValue: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 11 },
  catalogTabs: { height: 48, flexDirection: 'row', padding: 4, gap: 4, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.64)' },
  catalogTab: { flex: 1, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  catalogTabActive: { backgroundColor: colors.purple },
  catalogTabText: { color: colors.muted, fontFamily: fonts.bold, fontSize: 7, letterSpacing: 0.5 },
  catalogTabTextActive: { color: colors.white },
  markerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 11 },
  markerCard: { width: '48%', borderRadius: 22, borderCurve: 'continuous', padding: 10, backgroundColor: 'rgba(255,255,255,0.74)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.98)' },
  selected: { borderColor: '#A78BFA', backgroundColor: '#F5F3FF' },
  markerPreview: { height: 92, borderRadius: 16, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  markerShape: { width: 47, height: 47, borderRadius: 14, borderWidth: 4, transform: [{ rotate: '8deg' }] },
  sparkle: { position: 'absolute', right: 18, top: 17 },
  check: { position: 'absolute', right: 7, bottom: 7, width: 23, height: 23, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple },
  markerName: { color: colors.ink, fontFamily: fonts.semiBold, fontSize: 12, paddingTop: 9 },
  markerBody: { color: colors.muted, fontFamily: fonts.regular, fontSize: 9, paddingTop: 2 },
  priceRow: { minHeight: 19, flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 5 },
  owned: { color: colors.purple, fontFamily: fonts.bold, fontSize: 8, letterSpacing: 0.8 },
  price: { color: colors.muted, fontFamily: fonts.medium, fontSize: 9 },
  paletteList: { gap: 9 },
  paletteCard: { minHeight: 100, padding: 11, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, borderCurve: 'continuous', backgroundColor: 'rgba(255,255,255,0.76)', borderWidth: 1, borderColor: colors.white },
  themePreview: { width: 82, height: 72, padding: 8, flexDirection: 'row', alignItems: 'stretch', gap: 3, borderRadius: 16, overflow: 'hidden' },
  themeSwatch: { flex: 1, borderRadius: 6 },
  palettePreview: { width: 82, height: 72, padding: 8, flexDirection: 'row', alignItems: 'flex-end', gap: 3, borderRadius: 16, overflow: 'hidden', backgroundColor: '#E2E8F0' },
  paletteSwatch: { flex: 1, borderRadius: 6 },
  paletteCheck: { position: 'absolute', right: 5, top: 5, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple },
  paletteCopy: { flex: 1 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
});
