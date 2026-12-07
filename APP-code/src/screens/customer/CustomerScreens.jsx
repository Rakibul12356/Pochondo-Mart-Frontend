import { useQuery } from '@tanstack/react-query';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { orderApi } from '@/features/orders/order.api';
import { returnApi } from '@/features/returns/return.api';
import { notificationApi } from '@/features/notifications/notification.api';
import { queryKeys } from '@/api/queryKeys';
import { Badge, Button, Card, Muted, Screen, Title } from '@/components/ui';
import { formatBDT, formatDateTime } from '@/utils/formatters';
import { colors } from '@/theme/colors';

export const CustomerHomeScreen = ({ navigation }) => {
  const { user, logout, resetDemo } = useAuth();
  return (
    <Screen>
      <View style={styles.wrap}>
        <Title>Customer</Title>
        <Muted style={{ marginTop: 4 }}>{user?.name} · {user?.email}</Muted>
        <Card style={{ marginTop: 14, gap: 8 }}>
          <Button title="Browse shop" onPress={() => navigation.navigate('Shop')} />
          <Button title="My orders" variant="outline" onPress={() => navigation.navigate('Orders')} />
          <Button title="Returns" variant="outline" onPress={() => navigation.navigate('Returns')} />
          <Button title="Notifications" variant="outline" onPress={() => navigation.navigate('Notifications')} />
          <Button title="Logout" variant="danger" onPress={logout} />
          <Button title="Reset demo data" variant="outline" onPress={resetDemo} />
        </Card>
      </View>
    </Screen>
  );
};

export const CustomerOrdersScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { data: orders = [], isLoading } = useQuery({
    queryKey: queryKeys.orders.list({ customerId: user?.id }),
    queryFn: () => orderApi.getAllOrders({ customerId: user.id }),
    enabled: Boolean(user?.id),
  });

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={<Title style={{ marginBottom: 12 }}>My orders</Title>}
        data={orders}
        keyExtractor={(o) => o.id}
        ListEmptyComponent={<Muted>{isLoading ? 'Loading…' : 'No orders yet'}</Muted>}
        renderItem={({ item }) => (
          <Pressable onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}>
            <Card style={{ marginBottom: 10 }}>
              <View style={styles.rowBetween}>
                <Text style={styles.strong}>{item.id}</Text>
                <Badge label={item.status} tone="info" />
              </View>
              <Muted style={{ marginTop: 4 }}>{formatDateTime(item.createdAt)}</Muted>
              <Text style={styles.strong}>{formatBDT(item.totalAmount)}</Text>
              <Muted>
                {item.paymentMethod} · {item.paymentStatus}
                {item.paymentGateway ? ` · ${item.paymentGateway}` : ''}
              </Muted>
            </Card>
          </Pressable>
        )}
      />
    </Screen>
  );
};

export const CustomerOrderDetailScreen = ({ route, navigation }) => {
  const { orderId } = route.params;
  const { data: order, isLoading, refetch } = useQuery({
    queryKey: queryKeys.orders.detail(orderId),
    queryFn: () => orderApi.getOrderById(orderId),
  });

  if (isLoading || !order) {
    return (
      <Screen>
        <View style={styles.wrap}>
          <Muted>Loading…</Muted>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={
          <View style={{ marginBottom: 12 }}>
            <Title>{order.id}</Title>
            <Muted style={{ marginTop: 4 }}>
              {formatDateTime(order.createdAt)} · {order.paymentAccounting || order.paymentMethod}
            </Muted>
            <View style={[styles.rowBetween, { marginTop: 8 }]}>
              <Badge label={order.status} tone="info" />
              <Badge
                label={order.paymentStatus}
                tone={order.paymentStatus === 'FAILED' ? 'danger' : 'success'}
              />
            </View>
            {order.paymentStatus === 'FAILED' ? (
              <Button
                title="Retry payment"
                style={{ marginTop: 10 }}
                onPress={async () => {
                  await orderApi.retryPayment(orderId);
                  refetch();
                }}
              />
            ) : null}
          </View>
        }
        data={order.suborders || []}
        keyExtractor={(s) => s.id}
        renderItem={({ item: sub }) => (
          <Card style={{ marginBottom: 10 }}>
            <Text style={styles.strong}>
              {sub.sellerName} · {sub.id}
            </Text>
            <Badge label={sub.status} tone="info" />
            {(sub.items || []).map((it) => (
              <Muted key={it.id} style={{ marginTop: 4 }}>
                {it.productName} × {it.quantity} — {formatBDT(it.lineTotal)}
              </Muted>
            ))}
            {sub.courierProvider ? (
              <Muted style={{ marginTop: 6 }}>
                Courier: {sub.courierProvider} · {sub.courierAwb || sub.trackingCode}
              </Muted>
            ) : null}
          </Card>
        )}
        ListFooterComponent={
          <Button title="Back" variant="outline" onPress={() => navigation.goBack()} />
        }
      />
    </Screen>
  );
};

export const CustomerReturnsScreen = () => {
  const { user } = useAuth();
  const { data: returns = [] } = useQuery({
    queryKey: queryKeys.returns.list({ customerId: user?.id }),
    queryFn: () => returnApi.getAll({ customerId: user.id }),
    enabled: Boolean(user?.id),
  });
  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={<Title style={{ marginBottom: 12 }}>My returns</Title>}
        data={returns}
        keyExtractor={(r) => r.id}
        ListEmptyComponent={<Muted>No return requests</Muted>}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 10 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.strong}>{item.id}</Text>
              <Badge label={item.status} tone="warning" />
            </View>
            <Muted>
              {item.orderId} · {formatBDT(item.refundAmount)}
            </Muted>
          </Card>
        )}
      />
    </Screen>
  );
};

export const NotificationsScreen = () => {
  const { user } = useAuth();
  const { data: notifications = [] } = useQuery({
    queryKey: queryKeys.notifications.all(user?.id),
    queryFn: () => notificationApi.getForUser(user.id),
    enabled: Boolean(user?.id),
  });
  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={<Title style={{ marginBottom: 12 }}>Notifications</Title>}
        data={notifications}
        keyExtractor={(n) => n.id}
        ListEmptyComponent={<Muted>No notifications</Muted>}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 8 }}>
            <Text style={styles.strong}>{item.title}</Text>
            <Muted style={{ marginTop: 4 }}>{item.message}</Muted>
            <Muted style={{ marginTop: 4 }}>
              {(item.channels || ['IN_APP']).join(' · ')} · {formatDateTime(item.createdAt)}
            </Muted>
          </Card>
        )}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  strong: { fontWeight: '700', color: colors.text },
});
