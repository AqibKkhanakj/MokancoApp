import type { Ticket } from '../screens/tickets/tickets';

export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  Home: undefined;
  Tickets: undefined;
  Accounts: undefined;
  Documents: undefined;
  MarketingAssets: undefined;
  Ticket: { title: string; detail: string };
  TicketDetail: { id: string; ticket?: Ticket };
};

export type MenuTab = 'Home' | 'Tickets' | 'Accounts' | 'Documents' | 'MarketingAssets';
