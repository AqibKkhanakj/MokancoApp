import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AuthorizationStatus,
  getMessaging,
  getToken,
  registerDeviceForRemoteMessages,
  requestPermission,
} from '@react-native-firebase/messaging';
import { Send, X } from 'lucide-react-native';
import { colors } from '../../theme/palette';
import { messagesFor, sendMessage, showFcmToken, type ChatMessage } from './ticketChat';

type TicketChatProps = {
  visible: boolean;
  ticketId: string;
  title: string;
  onClose: () => void;
};

export function TicketChat({ visible, ticketId, title, onClose }: TicketChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => messagesFor(ticketId, title));
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (!visible) {
      return;
    }
    let cancelled = false;
    setMessages(showFcmToken(ticketId, 'Requesting notification permission and the FCM token...'));

    const loadToken = async () => {
      const cloudMessaging = getMessaging();
      const status = await requestPermission(cloudMessaging);
      const allowed =
        status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL;
      if (Platform.OS === 'ios') {
        await registerDeviceForRemoteMessages(cloudMessaging);
      }
      const token = await getToken(cloudMessaging);
      console.log('FCM Token:', token);
      const text = allowed
        ? `FCM Token: ${token}`
        : `Notification permission was not granted. FCM Token: ${token}`;
      if (!cancelled) {
        setMessages(showFcmToken(ticketId, text));
      }
    };

    loadToken().catch(error => {
      const reason = error instanceof Error ? error.message : 'Could not read the FCM token.';
      console.log('FCM Token:', reason);
      if (!cancelled) {
        setMessages(showFcmToken(ticketId, `FCM Token unavailable: ${reason}`));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [visible, ticketId]);

  const send = async () => {
    const text = draft.trim();
    if (!text) {
      return;
    }
    setDraft('');
    try {
      const token = await getToken(getMessaging());
      console.log('FCM Token:', token);
      setMessages(sendMessage(ticketId, text, `FCM Token: ${token}`));
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Could not read the FCM token.';
      console.log('FCM Token:', reason);
      setMessages(sendMessage(ticketId, text, `FCM Token unavailable: ${reason}`));
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-base font-semibold text-ink">Ticket chat</Text>
              <Text className="mt-0.5 text-xs text-line" numberOfLines={1}>
                {ticketId} · {title}
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close chat" onPress={onClose}>
              <X color={colors.ink} size={18} strokeWidth={1.75} />
            </Pressable>
          </View>

          <ScrollView style={styles.thread} contentContainerStyle={styles.threadContent}>
            {messages.map(message => {
              const mine = message.from === 'partner';
              return (
                <View key={message.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                  <Text className={`text-sm leading-5 ${mine ? 'text-surface' : 'text-ink'}`}>{message.text}</Text>
                  <Text className={`mt-1 text-[10px] ${mine ? 'text-canvas' : 'text-line'}`}>{message.at}</Text>
                </View>
              );
            })}
          </ScrollView>

          <View className="mt-3 flex-row items-center gap-2">
            <TextInput
              className="h-11 flex-1 rounded-xl px-3 text-sm text-ink"
              style={styles.input}
              placeholder="Write about this ticket"
              placeholderTextColor={colors.line}
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={send}
              returnKeyType="send"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send message"
              className="h-11 w-11 items-center justify-center rounded-xl bg-gold"
              onPress={send}
            >
              <Send color={colors.surface} size={16} strokeWidth={2} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(46, 46, 42, 0.45)',
  },
  sheet: {
    maxHeight: '78%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 24,
  },
  thread: {
    marginTop: 16,
    maxHeight: 360,
  },
  threadContent: {
    gap: 10,
    paddingBottom: 4,
  },
  bubble: {
    maxWidth: '84%',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: colors.ink,
  },
  theirs: {
    alignSelf: 'flex-start',
    backgroundColor: colors.canvas,
  },
  input: {
    backgroundColor: colors.canvas,
  },
});
