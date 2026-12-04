import type { RouteRecordRaw } from 'vue-router';

import MainLayout from '@/components/shared/MainLayout.vue';
import HomePage from '@/views/HomePage.vue';
import CreateTradingAccountPage from '@/views/accounts/CreateTradingAccountPage.vue';
import SubAccountsPage from '@/views/accounts/SubAccountsPage.vue';
import ForgotPasswordPage from '@/views/auth/ForgotPasswordPage.vue';
import LoginPage from '@/views/auth/LoginPage.vue';
import RegisterPage from '@/views/auth/RegisterPage.vue';
import TradingCalendarPage from '@/views/calendar/TradingCalendarPage.vue';
import DashboardPage from '@/views/dashboard/DashboardPage.vue';
import NotificationsPage from '@/views/notifications/NotificationsPage.vue';
import ProfilePage from '@/views/profile/ProfilePage.vue';
import StatisticsPage from '@/views/statistics/StatisticsPage.vue';
import AddTradePage from '@/views/trades/AddTradePage.vue';
import EditTradePage from '@/views/trades/EditTradePage.vue';
import TradeDetailPage from '@/views/trades/TradeDetailPage.vue';
import TradesPage from '@/views/trades/TradesPage.vue';

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: LoginPage,
    meta: { requiresGuest: true },
  },
  {
    path: '/register',
    name: 'register',
    component: RegisterPage,
    meta: { requiresGuest: true },
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: ForgotPasswordPage,
    meta: { requiresGuest: true },
  },
  {
    path: '/home',
    name: 'home',
    component: HomePage,
  },
  {
    path: '/',
    component: MainLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: SubAccountsPage,
        meta: { title: 'Mes sous-comptes', requiresAuth: true },
      },
      {
        path: 'accounts/new',
        name: 'account-create',
        component: CreateTradingAccountPage,
        meta: { title: 'Créer un sous-compte', requiresAuth: true },
      },
      {
        path: 'notifications',
        name: 'notifications',
        component: NotificationsPage,
        meta: { title: 'Notifications', requiresAuth: true },
      },
      {
        path: 'profile',
        name: 'profile',
        component: ProfilePage,
        meta: { title: 'Profil', requiresAuth: true },
      },
      {
        path: '',
        redirect: { name: 'dashboard' },
      },
    ],
  },
  {
    path: '/accounts/:accountId',
    component: MainLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'account-dashboard',
        component: DashboardPage,
        meta: { title: 'Tableau de bord', requiresAuth: true },
      },
      {
        path: 'trades',
        name: 'trades',
        component: TradesPage,
        meta: { title: 'Mes transactions', requiresAuth: true },
      },
      {
        path: 'trades/new',
        name: 'trade-create',
        component: AddTradePage,
        meta: { title: 'Nouvelle transaction', requiresAuth: true },
      },
      {
        path: 'trades/:id',
        name: 'trade-detail',
        component: TradeDetailPage,
        meta: { title: 'Détail de la transaction', requiresAuth: true },
      },
      {
        path: 'trades/:id/edit',
        name: 'trade-edit',
        component: EditTradePage,
        meta: { title: 'Modifier la transaction', requiresAuth: true },
      },
      {
        path: 'statistics',
        name: 'statistics',
        component: StatisticsPage,
        meta: { title: 'Statistiques', requiresAuth: true },
      },
      {
        path: 'calendar',
        name: 'calendar',
        component: TradingCalendarPage,
        meta: { title: 'Calendrier de trading', requiresAuth: true },
      },
      {
        path: '',
        redirect: { name: 'account-dashboard' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/login',
  },
];
