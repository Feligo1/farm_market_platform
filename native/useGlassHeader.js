import {useCallback, useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing} from 'react-native';

export default function useGlassHeader(tab) {
  const [height, setHeight] = useState(76);
  const progress = useRef(new Animated.Value(0)).current;
  const motion = useRef({last: 0, distance: 0, hidden: false, reduced: false});

  useEffect(() => {
    const update = reduced => {
      motion.current.reduced = reduced;
      if (reduced) progress.setValue(motion.current.hidden ? 1 : 0);
    };
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    AccessibilityInfo.isReduceMotionEnabled().then(update).catch(() => update(true));
    return () => subscription.remove();
  }, [progress]);

  useEffect(() => {
    Object.assign(motion.current, {last: 0, distance: 0, hidden: false});
    progress.setValue(0);
    return () => progress.stopAnimation();
  }, [tab, progress]);

  const onScroll = useCallback(({nativeEvent}) => {
    const {contentOffset, contentSize, layoutMeasurement} = nativeEvent;
    const y = Math.max(0, Math.min(contentOffset.y, contentSize.height - layoutMeasurement.height));
    const state = motion.current;
    const delta = y - state.last;
    state.last = y;
    if (!delta) return;
    state.distance = state.distance * delta > 0 ? state.distance + delta : delta;
    const hide = y > 12 && (state.hidden ? state.distance > -8 : y > height && state.distance >= 12);
    if (hide === state.hidden) return;
    state.hidden = hide;
    const target = hide ? 1 : 0;
    if (state.reduced) progress.setValue(target);
    else Animated.timing(progress, {
      toValue: target,
      duration: 320,
      easing: Easing.bezier(.2, .75, .25, 1),
      useNativeDriver: true,
    }).start();
  }, [height, progress]);

  return {
    height,
    onScroll,
    onLayout: event => setHeight(event.nativeEvent.layout.height),
    style: {
      position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2,
      opacity: progress.interpolate({inputRange: [0, 1], outputRange: [1, 0]}),
      transform: [{translateY: progress.interpolate({inputRange: [0, 1], outputRange: [0, -height]})}],
    },
  };
}
