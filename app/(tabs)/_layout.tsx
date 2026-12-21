import { Tabs } from 'expo-router';
import { Activity, Users, ArrowDownCircle, Gift, Wallet, BarChart3, UserPlus, LineChart, UsersRound, Bell, Target } from 'lucide-react-native';
import { colors } from '@/lib/theme';
import { useAuth } from '@/lib/auth';

export default function TabLayout() {
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary[500],
        tabBarInactiveTintColor: colors.neutral[400],
        tabBarStyle: {
          display: 'none',
        },
        tabBarLabelStyle: {
          fontFamily: 'Inter-Medium',
          fontSize: 11,
          marginTop: 2,
        },
      }}
    >
      {isAdmin ? (
        <Tabs.Screen
          name="index"
          options={{
            title: 'Менеджеры',
            tabBarIcon: ({ size, color }) => <Users size={size} color={color} />,
          }}
        />
      ) : (
        <Tabs.Screen
          name="index"
          options={{
            title: 'Профиль',
            tabBarIcon: ({ size, color }) => <Users size={size} color={color} />,
          }}
        />
      )}
      {isAdmin ? (
        <Tabs.Screen
          name="leads"
          options={{
            title: 'Клиенты',
            tabBarIcon: ({ size, color }) => <UserPlus size={size} color={color} />,
          }}
        />
      ) : (
        <Tabs.Screen name="leads" options={{ href: null }} />
      )}
      <Tabs.Screen
        name="analytics"
        options={{
          title: 'Аналитика',
          tabBarIcon: ({ size, color }) => <LineChart size={size} color={color} />,
        }}
      />
      {isAdmin ? (
        <Tabs.Screen name="team" options={{ href: null }} />
      ) : (
        <Tabs.Screen
          name="team"
          options={{
            title: 'Команда',
            tabBarIcon: ({ size, color }) => <UsersRound size={size} color={color} />,
          }}
        />
      )}
      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Транзакции',
          tabBarIcon: ({ size, color }) => <ArrowDownCircle size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="bonuses"
        options={{
          title: 'Бонусы',
          tabBarIcon: ({ size, color }) => <Gift size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="salaries"
        options={{
          title: 'Зарплаты',
          tabBarIcon: ({ size, color }) => <Wallet size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="targets"
        options={{
          title: 'Таргеты',
          tabBarIcon: ({ size, color }) => <Target size={size} color={color} />,
        }}
      />
      <Tabs.Screen name="wallets" options={{ href: null }} />
      {isAdmin ? (
        <Tabs.Screen
          name="reminders"
          options={{
            title: 'Напоминания',
            tabBarIcon: ({ size, color }) => <Bell size={size} color={color} />,
          }}
        />
      ) : (
        <Tabs.Screen name="reminders" options={{ href: null }} />
      )}
      {isAdmin ? (
        <Tabs.Screen
          name="audit"
          options={{
            title: 'Аудит',
            tabBarIcon: ({ size, color }) => <BarChart3 size={size} color={color} />,
          }}
        />
      ) : (
        <Tabs.Screen
          name="audit"
          options={{ href: null }}
        />
      )}
      {isAdmin ? (
        <Tabs.Screen
          name="activity"
          options={{
            title: 'Активность',
            tabBarIcon: ({ size, color }) => <Activity size={size} color={color} />,
          }}
        />
      ) : (
        <Tabs.Screen name="activity" options={{ href: null }} />
      )}
    </Tabs>
  );
}
