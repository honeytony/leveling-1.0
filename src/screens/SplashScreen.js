import {preloadShelf} from '../hooks/useShelf';
import React, {useEffect, useRef} from 'react';
import {AccessibilityInfo, Animated, Easing, View} from 'react-native';
import {StatusBar} from 'expo-status-bar';

export default function SplashScreen({navigation}) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    preloadShelf();
    let active = true;
    const timer = setTimeout(() => navigation.replace('Shelf'), 450);
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (!active || reduced) return;
      scale.setValue(.88);
      Animated.timing(scale, {
        toValue: 1,
        duration: 340,
        easing: Easing.out(Easing.back(1.5)),
        useNativeDriver: true,
      }).start();
    });
    return () => {
      active = false;
      clearTimeout(timer);
      scale.stopAnimation();
    };
  }, [navigation, scale]);

  return (
    <View style={{flex:1, backgroundColor:'#000', alignItems:'center', justifyContent:'center'}}>
      <StatusBar style="light"/>
      <Animated.Image
        source={require('../../assets/logo.png')}
        accessibilityLabel="MangaBox"
        resizeMode="contain"
        style={{width:'82%', maxWidth:600, aspectRatio:680/150, transform:[{scale}]}}
      />
    </View>
  );
}
