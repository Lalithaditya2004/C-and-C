import { useCallback, useEffect, useRef } from 'react';
import { useRewardedAd } from 'react-native-google-mobile-ads';

export function useRewardedAction(adUnitId: string, onReward: () => void) {
  const { isLoaded, isEarnedReward, isClosed, error, load, show } = useRewardedAd(adUnitId);
  const rewardRef = useRef(onReward);
  const handledRef = useRef(false);

  useEffect(() => {
    rewardRef.current = onReward;
  }, [onReward]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!isEarnedReward || handledRef.current) return;
    handledRef.current = true;
    rewardRef.current();
  }, [isEarnedReward]);

  useEffect(() => {
    if (!isClosed) return;
    handledRef.current = false;
    load();
  }, [isClosed, load]);

  const showAd = useCallback(() => {
    if (isLoaded) show();
    else load();
  }, [isLoaded, load, show]);

  return { showAd, isLoaded, error };
}
