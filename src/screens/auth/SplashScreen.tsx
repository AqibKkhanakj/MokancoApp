import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Screen } from '../../components/Screen';
import type { RootStackParamList } from '../../navigation/types';

type SplashScreenProps = NativeStackScreenProps<RootStackParamList, 'Splash'>;

const logo = require('../../assets/brand/moka-splash-light.png');

export function SplashScreen({ navigation }: SplashScreenProps) {
  const scale = useRef(new Animated.Value(0.08)).current;

  useEffect(() => {
    const animation = Animated.timing(scale, {
      toValue: 1,
      duration: 2400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) {
        navigation.replace('Login');
      }
    });
    return () => animation.stop();
  }, [navigation, scale]);

  return (
    <Screen background={require('../../assets/brand/d-bg.jpg')}>
      <Animated.View style={[styles.center, { transform: [{ scale }] }]}>
        <Image source={logo} accessibilityLabel="Moka and Company" resizeMode="contain" style={styles.logo} />
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 140,
    height: 140,
  },
});
