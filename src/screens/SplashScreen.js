import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { Image } from 'expo-image';

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ navigation }) {
  const videoRef = useRef(null);

  useEffect(() => {
    // Автоматический переход через 5 секунд
    const timeout = setTimeout(() => {
      navigation.replace('ChapterList');
    }, 1000);

    return () => clearTimeout(timeout);
  }, [navigation]);

  // Обработка окончания видео (если видео короче 5 секунд)
  const onVideoEnd = () => {
    navigation.replace('ChapterList');
  };

  return (
    <View style={styles.container}>
        <Image style={{width: 200, height: 200, position: 'absolute', left: width/2-100, top: 180, zIndex: 1,}} source={require('../../assets/logo.png')}/>
      <Video
        ref={videoRef}
        source={require('../../assets/splash.webm')} // Положите видео в assets/splash.mp4
        style={styles.video}
        resizeMode={ResizeMode.CONTAIN}
        shouldPlay={true}
        isLooping={true}
        onPlaybackStatusUpdate={(status) => {
          if (status.didJustFinish) {
            onVideoEnd();
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    display: 'flex',
    justifyContent: 'flex-end',
    backgroundColor: '#000',
    position: 'relative',
    height: height
  },
  video: {
    height: height,
    position:'absolute',
    backgroundColor: '#000',
    left: 0,
    right: 0,
    top: height*0.3,
    bottom: 0,
},

});