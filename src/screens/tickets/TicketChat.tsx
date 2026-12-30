import { useEffect, useRef, useState } from 'react';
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
  type ScrollViewInstance,
} from 'react-native';
import { Send, X } from 'lucide-react-native';
import { useAppSelector } from '../../app/hooks';
import { apiErrorMessage } from '../../services/api/errors';
import { useGetMessagesQuery, useSendMessageMutation } from '../../services/api/messagesApi';
import { getTicketSocket, joinTicketRoom } from '../../services/socket/ticketSocket';
import { colors } from '../../theme/palette';

type TicketChatProps = {
  visible: boolean;
  ticketId: string;
  recordId: string;
  title: string;
  closed?: boolean;
  onClose: () => void;
};

function when(value: string) {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString();
}

export function TicketChat({
  visible,
  ticketId,
  recordId,
  title,
  closed = false,
  onClose,
}: TicketChatProps) {
  const token = useAppSelector(state => state.auth.token);
  const userId = useAppSelector(state => state.auth.user?.id ?? '');
  const [draft, setDraft] = useState('');
  const threadRef = useRef<ScrollViewInstance>(null);
  const skip = !visible || !token || !recordId;
  const { data, isLoading, isError, error, refetch } = useGetMessagesQuery(recordId, {
    skip,
    refetchOnMountOrArgChange: true,
    pollingInterval: skip ? 0 : 3000,
  });
  const [postMessage, { isLoading: sending }] = useSendMessageMutation();
  const messages = data?.messages ?? [];
  const lastMessageId = messages[messages.length - 1]?.id ?? '';

  useEffect(() => {
    if (skip || !token) {
      return;
    }
    const leave = joinTicketRoom(token, recordId);
    const socket = getTicketSocket(token);
    const onNewMessage = (payload: { ticketId?: unknown }) => {
      if (String(payload?.ticketId ?? '') === recordId) {
        refetch();
      }
    };
    socket?.on('message:new', onNewMessage);
    return () => {
      socket?.off('message:new', onNewMessage);
      leave();
    };
  }, [skip, token, recordId, refetch]);

  const scrollToLatest = () => {
    threadRef.current?.scrollToEnd({ animated: true });
  };

  useEffect(() => {
    if (!visible) {
      return;
    }
    const timer = setTimeout(scrollToLatest, 50);
    return () => clearTimeout(timer);
  }, [visible, messages.length, lastMessageId]);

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

          <ScrollView
            ref={threadRef}
            style={styles.thread}
            contentContainerStyle={styles.threadContent}
            onContentSizeChange={scrollToLatest}
          >
            {isLoading ? (
              <Text className="text-sm text-line">Loading messages...</Text>
            ) : isError ? (
              <Text className="text-sm text-danger">{apiErrorMessage(error)}</Text>
            ) : (
              messages.map(message => {
                const mine = Boolean(userId) && message.senderId === userId;
                return (
                  <View key={message.id} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                    {!mine && message.senderName ? (
                      <Text className="mb-1 text-[10px] font-semibold text-line">{message.senderName}</Text>
                    ) : null}
                    <Text className={`text-sm leading-5 ${mine ? 'text-surface' : 'text-ink'}`}>
                      {message.text_message || message.text}
                    </Text>
                    <Text className={`mt-1 text-[10px] ${mine ? 'text-canvas' : 'text-line'}`}>
                      {when(message.createdAt)}
                    </Text>
                  </View>
                );
              })
            )}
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
