import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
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
import { TicketChat } from './TicketChat';
import { findTicket } from './tickets';

type TicketDetailScreenProps = NativeStackScreenProps<RootStackParamList, 'TicketDetail'>;

export function TicketDetailScreen({ navigation, route }: TicketDetailScreenProps) {
  const ticket = findTicket(route.params.id);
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
            <BackButton onPress={() => navigation.goBack()} />

            {ticket ? (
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

                <AppButton
                  title="Chat"
                  onPress={() => setChatOpen(true)}
                  className="mt-4 w-full"
                  icon={<MessageCircle color={colors.surface} size={16} strokeWidth={1.75} />}
                />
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
            title={ticket.title}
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
