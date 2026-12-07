import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Check, Eye, EyeOff, Fingerprint, Lock, Mail, ScanFace } from 'lucide-react-native';
import { useForm } from 'react-hook-form';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button } from 'react-native-paper';
import { useAppDispatch } from '../../app/hooks';
import { BrandLogo } from '../../components/BrandLogo';
import { FormField } from '../../components/FormField';
import { Screen } from '../../components/Screen';
import { setCredentials } from '../../features/auth/authSlice';
import { registerNotificationIfNeeded } from '../../features/notification/registerNotification';
import type { RootStackParamList } from '../../navigation/types';
import { useLoginMutation } from '../../services/api/authApi';
import { apiErrorMessage } from '../../services/api/errors';
import { colors } from '../../theme/palette';
import type { LoginFormValues } from './loginSchema';

type LoginScreenProps = NativeStackScreenProps<RootStackParamList, 'Login'>;

function fieldMessages(message: string) {
  const email: string[] = [];
  const password: string[] = [];
  message
    .split(';')
    .map(part => part.trim())
    .filter(Boolean)
    .forEach(part => {
      const lower = part.toLowerCase();
      if (lower.includes('email')) {
        email.push(part);
      } else {
        password.push(part);
      }
    });
  return {
    email: email.join(' '),
    password: password.join(' '),
  };
}

export function LoginScreen({ navigation }: LoginScreenProps) {
  const dispatch = useAppDispatch();
  const [login, { isLoading }] = useLoginMutation();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [remember, setRemember] = useState(true);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const { control, handleSubmit } = useForm<LoginFormValues>({
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setEmailError('');
    setPasswordError('');
    try {
      const session = await login(values).unwrap();
      dispatch(setCredentials(session));
      await registerNotificationIfNeeded(session.user.id);
      navigation.replace('Home');
    } catch (error) {
      const fields = fieldMessages(apiErrorMessage(error));
      setEmailError(fields.email);
      setPasswordError(fields.password);
    }
  };

  return (
    <Screen background={require('../../assets/brand/d-bg.jpg')}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View className="flex-1 justify-between px-6 py-4">
          <View className="mt-16 items-center">
            <BrandLogo className="h-14 w-60" />
            <Text className="mt-2 text-center text-sm font-medium tracking-[1px] text-ink">
              Yamani Speciality Coffee
            </Text>
            <Text className="mt-10 text-center text-3xl font-semibold text-canvas">
              Welcome
            </Text>
            <Text className="mt-1 text-center text-base leading-6 text-canvas">
              Sign in to your Moka & Co{'\n'}partner account.
            </Text>
          </View>

          <View>
            <View className="gap-2">
              <FormField
                control={control}
                name="email"
                placeholder="Email"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                size="md"
                message={emailError}
                onValueChange={() => setEmailError('')}
                icon={<Mail color={colors.canvas} size={18} strokeWidth={1.75} />}
              />
              <FormField
                control={control}
                name="password"
                placeholder="Password"
                autoCapitalize="none"
                autoComplete="password"
                autoCorrect={false}
                secureTextEntry={!passwordVisible}
                textContentType="password"
                size="md"
                message={passwordError}
                onValueChange={() => setPasswordError('')}
                icon={<Lock color={colors.canvas} size={18} strokeWidth={1.75} />}
                trailing={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
                    hitSlop={8}
                    onPress={() => setPasswordVisible(current => !current)}
                  >
                    {passwordVisible ? (
                      <EyeOff color={colors.canvas} size={18} strokeWidth={1.75} />
                    ) : (
                      <Eye color={colors.canvas} size={18} strokeWidth={1.75} />
                    )}
                  </Pressable>
                }
              />
            </View>

            <View className="mt-3 flex-row items-center">
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: remember }}
              className="flex-row items-center gap-2"
              onPress={() => setRemember(current => !current)}
            >
              <View
                className={`h-5 w-5 items-center justify-center rounded-md ${
                  remember ? 'bg-canvas' : 'border border-canvas bg-surface'
                }`}
              >
                {remember ? (
                  <Check color={colors.ink} size={14} strokeWidth={3} />
                ) : null}
              </View>
              <Text className="text-sm text-canvas">Remember me</Text>
            </Pressable>
          </View>

          <Button
            mode="contained"
            style={styles.signIn}
            contentStyle={styles.signInContent}
            labelStyle={styles.signInLabel}
            loading={isLoading}
            disabled={isLoading}
            onPress={() => {
              handleSubmit(onSubmit)();
            }}
          >
            Sign in
          </Button>
          </View>

          <View className="mb-8">
            <View className="flex-row items-center gap-3">
              <View className="h-px flex-1 bg-canvas" />
              <Text className="text-xs text-canvas">or sign in with</Text>
              <View className="h-px flex-1 bg-canvas" />
            </View>

            <View className="mt-3 flex-row justify-center gap-8">
              <Pressable accessibilityRole="button" className="items-center" onPress={() => undefined}>
                <View className="h-11 w-14 items-center justify-center rounded-2xl border border-canvas">
                  <ScanFace color={colors.canvas} size={22} strokeWidth={1.75} />
                </View>
                <Text className="mt-1 text-xs text-canvas">Face ID</Text>
              </Pressable>
              <Pressable accessibilityRole="button" className="items-center" onPress={() => undefined}>
                <View className="h-11 w-14 items-center justify-center rounded-2xl border border-canvas">
                  <Fingerprint color={colors.canvas} size={22} strokeWidth={1.75} />
                </View>
                <Text className="mt-1 text-xs text-canvas">Fingerprint</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  signIn: {
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 0,
  },
  signInContent: {
    height: 44,
  },
  signInLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});
