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
import { Send, X } from 'lucide-react-native';
import { useSendMessageMutation } from '../../services/api/messagesApi';
import { colors } from '../../theme/palette';

type ChatMessage = {
  id: string;
  from: 'partner' | 'support';
  text: string;
  at: string;
};

type TicketChatProps = {
  visible: boolean;
  ticketId: string;
  recordId: string;
  title: string;
  closed?: boolean;
  onClose: () => void;
};

const threads = new Map<string, ChatMessage[]>();

export function TicketChat({
  visible,
  ticketId,
  recordId,
  title,
  closed = false,
  onClose,
}: TicketChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [...(threads.get(ticketId) ?? [])]);
  const [draft, setDraft] = useState('');
  const [postMessage, { isLoading: sending }] = useSendMessageMutation();

  useEffect(() => {
    if (!visible) {
      return;
    }
    setMessages([...(threads.get(ticketId) ?? [])]);
  }, [visible, ticketId, title]);

  const send = async () => {
    const text = draft.trim();
    if (closed || sending || !text || !recordId) {
      return;
    }
    try {
      await postMessage({ ticketId: recordId, text_message: text }).unwrap();
    } catch {
      return;
    }
    setDraft('');
    const thread = threads.get(ticketId) ?? [];
    thread.push({
      id: `${ticketId}-${Date.now()}`,
      from: 'partner',
      text,
      at: 'Just now',
    });
    threads.set(ticketId, thread);
    setMessages([...thread]);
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

          <View className="mt-3 flex-row items-center gap-2" style={closed ? styles.locked : undefined}>
            <TextInput
              className="h-11 flex-1 rounded-xl px-3 text-sm text-ink"
              style={styles.input}
              placeholder={closed ? 'Chat is not available' : 'Write about this ticket'}
              placeholderTextColor={colors.line}
              value={draft}
              editable={!closed && !sending}
              onChangeText={setDraft}
              onSubmitEditing={() => {
                send().catch(() => undefined);
              }}
              returnKeyType="send"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send message"
              accessibilityState={{ disabled: closed || sending }}
              disabled={closed || sending}
              className="h-11 w-11 items-center justify-center rounded-xl bg-gold"
              onPress={() => {
                send().catch(() => undefined);
              }}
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
    ...StyleSheet.absoluteFill,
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
  locked: {
    opacity: 0.45,
  },
});
