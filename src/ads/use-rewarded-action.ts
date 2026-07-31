import { useCallback, useEffect, useRef } from 'react';
import { useRewardedAd } from 'react-native-google-mobile-ads';

export function useRewardedAction(
  adUnitId: string,
  onReward: () => void,
  { preload = true }: { preload?: boolean } = {},
) {
  const { isLoaded, isEarnedReward, isClosed, error, load, show } = useRewardedAd(adUnitId);
  const rewardRef = useRef(onReward);
  const handledRef = useRef(false);
  const showWhenLoadedRef = useRef(false);

  useEffect(() => {
    rewardRef.current = onReward;
  }, [onReward]);

  useEffect(() => {
    if (preload) load();
  }, [load, preload]);

  useEffect(() => {
    if (!isLoaded || !showWhenLoadedRef.current) return;
    showWhenLoadedRef.current = false;
    show();
  }, [isLoaded, show]);

  useEffect(() => {
    if (!isEarnedReward || handledRef.current) return;
    handledRef.current = true;
    rewardRef.current();
  }, [isEarnedReward]);

  useEffect(() => {
    if (!isClosed) return;
    handledRef.current = false;
    if (preload) load();
  }, [isClosed, load, preload]);

  useEffect(() => {
    if (error) showWhenLoadedRef.current = false;
  }, [error]);

  const showAd = useCallback(() => {
    if (isLoaded) show();
    else {
      showWhenLoadedRef.current = true;
      load();
    }
  }, [isLoaded, load, show]);

  return { showAd, isLoaded, error };
}
