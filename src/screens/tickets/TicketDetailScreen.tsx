import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MessageCircle } from 'lucide-react-native';
import { AppButton } from '../../components/AppButton';
import { BackButton } from '../../components/BackButton';
import { FooterMenu } from '../../components/FooterMenu';
import { Screen } from '../../components/Screen';
import { StatusBadge } from '../../components/StatusBadge';
import { WorkspaceHeader } from '../../components/WorkspaceHeader';
import type { RootStackParamList } from '../../navigation/types';
import { colors } from '../../theme/palette';
import { useAppSelector } from '../../app/hooks';
import { apiErrorMessage } from '../../services/api/errors';
import { useGetTicketQuery } from '../../services/api/ticketsApi';
import { TicketChat } from './TicketChat';
import { findTicket, ticketFromApi } from './tickets';

type TicketDetailScreenProps = NativeStackScreenProps<RootStackParamList, 'TicketDetail'>;

export function TicketDetailScreen({ navigation, route }: TicketDetailScreenProps) {
  const token = useAppSelector(state => state.auth.token);
  const skipFetch = !token || route.params.id.startsWith('TK-');
  const { data, isLoading, isError, error, refetch, isUninitialized } = useGetTicketQuery(route.params.id, {
    skip: skipFetch,
    refetchOnMountOrArgChange: true,
  });
  const fetched = data?.ticket ? ticketFromApi(data.ticket) : undefined;
  const ticket = fetched ?? route.params.ticket ?? findTicket(route.params.id);
  const chatLocked = !ticket || ticket.assignee === 'Unassigned' || ticket.status === 'Completed';

  useFocusEffect(
    useCallback(() => {
      if (!skipFetch && !isUninitialized) {
        refetch();
      }
    }, [skipFetch, isUninitialized, refetch]),
  );
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <Screen>
      <View className="flex-1">
        <WorkspaceHeader />
        <View className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <BackButton
              onPress={() =>
                navigation.reset({
                  index: 1,
                  routes: [{ name: 'Home' }, { name: 'Tickets' }],
                })
              }
            />

            {!token && !ticket ? (
              <Text className="mt-6 text-sm text-danger">Sign in again to open this ticket.</Text>
            ) : isLoading && !ticket ? (
              <Text className="mt-6 text-sm text-line">Loading ticket...</Text>
            ) : isError && !ticket ? (
              <Text className="mt-6 text-sm text-danger">{apiErrorMessage(error)}</Text>
            ) : ticket ? (
              <View className="mt-4">
                <View className="rounded-2xl p-4" style={styles.surface}>
                  <View className="flex-row items-start justify-between gap-3">
                    <View className="flex-1">
                      <Text className="text-sm font-semibold text-gold">{ticket.id}</Text>
                      <Text className="mt-1 text-2xl font-semibold text-ink">{ticket.title}</Text>
                      <Text className="mt-1 text-sm text-line">
                        {ticket.category} · {ticket.location}
                      </Text>
                    </View>
                    <View className="items-end gap-2">
                      <StatusBadge label={ticket.status} />
                      <View className="rounded-full px-2.5 py-1" style={styles.priority}>
                        <Text className="text-[11px] font-semibold text-gold">{ticket.priority}</Text>
                      </View>
                      <View style={styles.progress}>
                        <Text className="text-[10px] font-semibold text-ink">{ticket.progress}%</Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View className="mt-3 flex-row flex-wrap rounded-2xl px-4 py-2" style={styles.surface}>
                  <Meta label="Requester" value={ticket.requester} />
                  <Meta label="Assignee" value={ticket.assignee} />
                  <Meta label="Created" value={ticket.created} />
                  <Meta label="Deadline" value={ticket.deadline} />
                </View>

                <View className="mt-3 rounded-2xl px-4 py-4" style={styles.surface}>
                  <Text className="text-[11px] font-semibold tracking-wide text-line">DESCRIPTION</Text>
                  <Text className="mt-2 text-sm leading-5 text-ink">{ticket.description}</Text>
                </View>

                {ticket.status === 'Completed' && ticket.resolution ? (
                  <View className="mt-3 rounded-2xl px-4 py-4" style={styles.resolution}>
                    <Text className="text-[11px] font-semibold tracking-wide" style={styles.resolutionLabel}>
                      RESOLUTION
                    </Text>
                    <Text className="mt-2 text-sm leading-5 text-ink">{ticket.resolution}</Text>
                    {ticket.recordedBy ? (
                      <Text className="mt-3 text-xs" style={styles.resolutionMeta}>
                        Recorded by {ticket.recordedBy}
                        {ticket.resolvedAt && ticket.resolvedAt !== '—' ? ` · ${ticket.resolvedAt}` : ''}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                <AppButton
                  title="Chat"
                  onPress={() => setChatOpen(true)}
                  disabled={chatLocked}
                  className="mt-4 w-full"
                  icon={<MessageCircle color={colors.surface} size={16} strokeWidth={1.75} />}
                />
                {ticket.assignee === 'Unassigned' ? (
                  <Text className="mt-2 text-center text-xs text-line">
                    Chat opens after this ticket is assigned.
                  </Text>
                ) : null}
              </View>
            ) : (
              <Text className="mt-6 text-sm text-line">This ticket could not be found.</Text>
            )}
          </ScrollView>
        </View>
        <FooterMenu current="Tickets" />
        {ticket ? (
          <TicketChat
            visible={chatOpen}
            ticketId={ticket.id}
            recordId={ticket.recordId || route.params.id}
            title={ticket.title}
            closed={ticket.status === 'Completed' || ticket.assignee === 'Unassigned'}
            onClose={() => setChatOpen(false)}
          />
        ) : null}
      </View>
    </Screen>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View className="w-1/2 py-3 pr-3">
      <Text className="text-[10px] font-semibold tracking-wide text-line">{label.toUpperCase()}</Text>
      <Text className="mt-1 text-sm font-semibold text-ink">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  surface: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#EAE8E2',
  },
  priority: {
    backgroundColor: '#F3E6D4',
  },
  resolution: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  resolutionLabel: {
    color: '#065F46',
  },
  resolutionMeta: {
    color: '#065F46',
  },
  progress: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
});
