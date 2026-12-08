
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useForm } from 'react-hook-form';

import { useAppDispatch, useAppSelector } from '../app/hooks';
import type { RootStackParamList } from '../navigation/types';
import { apiErrorMessage } from '../services/api/errors';
import { ticketsApi, useCreateTicketMutation, type ApiTicket } from '../services/api/ticketsApi';
import { colors } from '../theme/palette';
import { ticketFromApi } from '../screens/tickets/tickets';
import { FormField } from './FormField';
import { AppButton } from './AppButton';

type TicketFormValues = {
  category: string;
  title: string;
  description: string;
};

type CreateTicketModalProps = {
  visible: boolean;
  category: string;
  onClose: () => void;
};

export function CreateTicketModal({
  visible,
  category,
  onClose,
}: CreateTicketModalProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dispatch = useAppDispatch();
  const user = useAppSelector(state => state.auth.user);
  const [createTicket, { isLoading }] = useCreateTicketMutation();
  const [formError, setFormError] = useState('');
  const [holding, setHolding] = useState(false);
  const wasVisible = useRef(false);
  const {
    control,
    handleSubmit,
    reset,
  } = useForm<TicketFormValues>({
    defaultValues: {
      category: 'General',
      title: '',
      description: '',
    },
  });

  // Prefill category and reset fields whenever modal opens.
  useEffect(() => {
    if (visible && !wasVisible.current) {
      setFormError('');
      setHolding(false);
      reset({
        category,
        title: '',
        description: '',
      });
    }
    wasVisible.current = visible;
  }, [visible, category, reset]);

  const submit = async (data: TicketFormValues) => {
    setFormError('');
    if (!user?.locationId) {
      setFormError('Your account has no location.');
      return;
    }
    setHolding(true);
    try {
      const result = await createTicket({
        title: data.title.trim(),
        description: data.description.trim(),
        category: data.category.trim(),
        priority: 'p2',
        locationId: user.locationId,
      }).unwrap();
      await showCreated(result.ticket, data.title.trim());
    } catch (error) {
      console.log('Create ticket failed:', error);
      const status =
        error && typeof error === 'object' && 'status' in error
          ? (error as { status?: unknown }).status
          : undefined;
      if (status === 'TIMEOUT_ERROR' || status === 'FETCH_ERROR' || status === 0) {
        await showCreated(null, data.title.trim());
        return;
      }
      setHolding(false);
      setFormError(apiErrorMessage(error));
    }
  };

  const showCreated = async (created: ApiTicket | null | undefined, title: string) => {
    const ticket = created?.id ? created : await ticketFromList(title);
    if (ticket?.id) {
      rememberCreatedTicket(ticket);
    }
    refreshTicketList();
    onClose();
    if (!ticket?.id) {
      setHolding(false);
      return;
    }
    navigation.reset({
      index: 2,
      routes: [
        { name: 'Home' },
        { name: 'Tickets' },
        {
          name: 'TicketDetail',
          params: { id: ticket.id, ticket: ticketFromApi(ticket, user.name) },
        },
      ],
    });
  };

  const rememberCreatedTicket = (created: ApiTicket | null | undefined) => {
    if (!created?.id) {
      return;
    }
    try {
      dispatch(
        ticketsApi.util.updateQueryData('getTickets', undefined, draft => {
          const current = Array.isArray(draft.tickets) ? draft.tickets : [];
          draft.tickets = [created, ...current.filter(item => item.id !== created.id)];
        }),
      );
    } catch {
      // The list refetch still loads the new ticket.
    }
  };

  const refreshTicketList = () => {
    const refresh = dispatch(
      ticketsApi.endpoints.getTickets.initiate(undefined, { forceRefetch: true }),
    );
    refresh.unsubscribe();
  };

  const ticketFromList = async (title: string) => {
    try {
      const refresh = dispatch(
        ticketsApi.endpoints.getTickets.initiate(undefined, { forceRefetch: true }),
      );
      const refreshed = await refresh.unwrap();
      refresh.unsubscribe();
      return refreshed.tickets
        .filter(item => item.title.trim() === title)
        .sort(
          (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
        )[0];
    } catch {
      return undefined;
    }
  };

  const locked = holding || isLoading;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={locked ? undefined : onClose}
    >
      <View style={styles.backdrop} pointerEvents="auto">
        {/* Outside press to close */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={locked ? undefined : onClose}
          accessibilityLabel="Close create ticket"
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardContainer}
        >
          <View style={styles.modalCard} pointerEvents={locked ? 'none' : 'auto'}>
            {/* Header */}
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heading}>Create ticket</Text>
                <Text style={styles.subtitle}>
                  Submit a new request to the ticket queue.
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={10}
                disabled={locked}
                onPress={onClose}
                style={[styles.closeButton, locked ? styles.disabled : null]}
              >
                <X
                  color={colors.ink}
                  size={20}
                  strokeWidth={1.75}
                />
              </Pressable>
            </View>

            {/* Form */}
            <ScrollView
              style={styles.form}
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              <View className="gap-5">
                <FormField
                  control={control}
                  name="category"
                  label="Category"
                  placeholder="Category"
                  required
                  tone="dark"
                  rules={{
                    required: 'Category is required.',
                  }}
                />

                <FormField
                  control={control}
                  name="title"
                  label="Title"
                  placeholder="Enter ticket title"
                  required
                  tone="dark"
                  rules={{
                    required: 'Title is required.',
                  }}
                />

                <FormField
                  control={control}
                  name="description"
                  label="Description"
                  placeholder="Describe your issue or request..."
                  required
                  tone="dark"
                  multiline
                  rules={{
                    required: 'Description is required.',
                  }}
                />
              </View>
            </ScrollView>

            {formError ? (
              <Text style={styles.formError}>{formError}</Text>
            ) : null}

            {/* Footer */}
            <View style={styles.footer}>
              <Pressable
                accessibilityRole="button"
                disabled={locked}
                onPress={onClose}
                style={[styles.cancelButton, locked ? styles.disabled : null]}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>

              <AppButton
                title={isLoading ? 'Creating...' : 'Create ticket'}
                disabled={locked}
                onPress={() => {
                  handleSubmit(submit)();
                }}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(46, 46, 42, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },

  keyboardContainer: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '100%',
    justifyContent: 'center',
  },

  modalCard: {
    width: '100%',
    maxHeight: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 15,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EDE8',
  },

  heading: {
    fontSize: 21,
    fontWeight: '700',
    color: colors.ink,
  },

  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: '#77736D',
    marginTop: 5,
  },

  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F6F5F3',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },

  form: {
    flexShrink: 1,
  },

  formContent: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 24,
  },

  formError: {
    paddingHorizontal: 22,
    paddingBottom: 4,
    fontSize: 13,
    lineHeight: 18,
    color: colors.danger,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 22,
    paddingVertical: 18,
    backgroundColor: '#FFFFFF',
  },

  cancelButton: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },

  cancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },

  disabled: {
    opacity: 0.45,
  },
});
