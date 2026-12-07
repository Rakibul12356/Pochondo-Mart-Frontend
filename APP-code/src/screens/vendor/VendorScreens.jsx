import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { orderApi } from '@/features/orders/order.api';
import { productApi } from '@/features/products/product.api';
import { walletApi } from '@/features/wallets/wallet.api';
import { withdrawalApi } from '@/features/withdrawals/withdrawal.api';
import { returnApi } from '@/features/returns/return.api';
import { queryKeys } from '@/api/queryKeys';
import { Badge, Button, Card, Input, Muted, Screen, Title } from '@/components/ui';
import { formatBDT, formatDateTime } from '@/utils/formatters';
import { COURIER_PROVIDERS, ORDER_STATUS } from '@/constants/orderStatus';
import { getAllowedNextStatuses } from '@/utils/businessLogic';
import { colors } from '@/theme/colors';

export const VendorHomeScreen = ({ navigation }) => {
  const { user, logout } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const { data: wallet } = useQuery({
    queryKey: queryKeys.wallets.vendor(vendorId),
    queryFn: () => walletApi.getVendorWallet(vendorId),
    enabled: Boolean(vendorId),
  });
  const summary = wallet?.summary || {};

  return (
    <Screen>
      <View style={styles.wrap}>
        <Title>{user?.vendorProfile?.storeName || 'Vendor'}</Title>
        <Muted style={{ marginTop: 4 }}>
          Status: {user?.vendorProfile?.status || '—'} · {user?.email}
        </Muted>
        <View style={styles.stats}>
          <Stat label="Available" value={formatBDT(summary.availableBalance || 0)} />
          <Stat label="Hold" value={formatBDT(summary.holdBalance || 0)} />
          <Stat label="Withdrawn" value={formatBDT(summary.totalWithdrawn || 0)} />
        </View>
        <Card style={{ gap: 8, marginTop: 8 }}>
          <Button title="Orders" onPress={() => navigation.navigate('Orders')} />
          <Button title="Products" variant="outline" onPress={() => navigation.navigate('Products')} />
          <Button title="Returns" variant="outline" onPress={() => navigation.navigate('Returns')} />
          <Button title="Withdrawals" variant="outline" onPress={() => navigation.navigate('Withdrawals')} />
          <Button title="Logout" variant="danger" onPress={logout} />
        </Card>
      </View>
    </Screen>
  );
};

export const VendorOrdersScreen = ({ navigation }) => {
  const { user } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const { data: suborders = [] } = useQuery({
    queryKey: queryKeys.orders.suborders({ vendorId }),
    queryFn: () => orderApi.getSuborders({ vendorId }),
    enabled: Boolean(vendorId),
  });

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={<Title style={{ marginBottom: 12 }}>Vendor orders</Title>}
        data={suborders}
        keyExtractor={(s) => s.id}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 10 }}>
            <Text style={styles.strong}>
              {item.id} · {item.parentOrderId}
            </Text>
            <Badge label={item.status} tone="info" />
            <Muted style={{ marginTop: 4 }}>
              {item.customerName} · {formatBDT(item.subtotal)}
            </Muted>
            <Button
              title="Manage"
              variant="outline"
              style={{ marginTop: 8, height: 36 }}
              onPress={() => navigation.navigate('SuborderDetail', { suborderId: item.id })}
            />
          </Card>
        )}
      />
    </Screen>
  );
};

export const VendorSuborderDetailScreen = ({ route }) => {
  const { suborderId } = route.params;
  const qc = useQueryClient();
  const { data: sub, refetch } = useQuery({
    queryKey: queryKeys.orders.suborderDetail(suborderId),
    queryFn: () => orderApi.getSuborderById(suborderId),
  });
  const [courier, setCourier] = useState(COURIER_PROVIDERS[0]);

  if (!sub) {
    return (
      <Screen>
        <View style={styles.wrap}>
          <Muted>Loading…</Muted>
        </View>
      </Screen>
    );
  }

  const next = getAllowedNextStatuses(sub.status);

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={
          <View>
            <Title>{sub.id}</Title>
            <Muted style={{ marginTop: 4 }}>
              {sub.sellerName} · Parent {sub.parentOrderId}
            </Muted>
            <Badge label={sub.status} tone="info" />
            {sub.vendorSuspendedHold ? (
              <Muted style={{ marginTop: 8, color: colors.warning }}>
                Vendor suspended — fulfillment on hold
              </Muted>
            ) : null}
            <Card style={{ marginTop: 12 }}>
              <Muted>Courier (mock logistics)</Muted>
              {sub.courierProvider ? (
                <Text style={styles.strong}>
                  {sub.courierProvider} · {sub.courierAwb}
                </Text>
              ) : (
                <>
                  <View style={styles.rowWrap}>
                    {COURIER_PROVIDERS.map((c) => (
                      <Button
                        key={c}
                        title={c}
                        variant={courier === c ? 'primary' : 'outline'}
                        style={styles.chipBtn}
                        onPress={() => setCourier(c)}
                      />
                    ))}
                  </View>
                  <Button
                    title="Assign courier"
                    style={{ marginTop: 8 }}
                    onPress={async () => {
                      try {
                        await orderApi.assignCourier(suborderId, { courierProvider: courier });
                        refetch();
                      } catch (err) {
                        Alert.alert('Error', err.message);
                      }
                    }}
                  />
                </>
              )}
            </Card>
            <Text style={[styles.strong, { marginTop: 14 }]}>Advance status</Text>
          </View>
        }
        data={next}
        keyExtractor={(s) => s}
        renderItem={({ item: st }) => (
          <Button
            title={st}
            variant={st === ORDER_STATUS.CANCELLED ? 'danger' : 'outline'}
            style={{ marginTop: 8 }}
            onPress={async () => {
              try {
                await orderApi.updateSuborderStatus(suborderId, st);
                qc.invalidateQueries({ queryKey: queryKeys.orders.all });
                refetch();
              } catch (err) {
                Alert.alert('Blocked', err.message);
              }
            }}
          />
        )}
      />
    </Screen>
  );
};

export const VendorProductsScreen = () => {
  const { user } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const { data: products = [] } = useQuery({
    queryKey: queryKeys.products.list({ vendorId }),
    queryFn: () => productApi.getAll({ vendorId }),
    enabled: Boolean(vendorId),
  });
  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={<Title style={{ marginBottom: 12 }}>Products</Title>}
        data={products}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 8 }}>
            <Text style={styles.strong}>{item.name}</Text>
            <Muted>
              {formatBDT(item.effectivePrice)} · stock {item.stock}
            </Muted>
            <Badge label={item.status} tone="success" />
          </Card>
        )}
      />
    </Screen>
  );
};

export const VendorWithdrawalsScreen = () => {
  const { user } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const qc = useQueryClient();
  const methods = user?.vendorProfile?.payoutMethods || [];
  const [amount, setAmount] = useState('');
  const [methodId, setMethodId] = useState(methods.find((m) => m.isDefault)?.id || methods[0]?.id || '');
  const { data: wallet } = useQuery({
    queryKey: queryKeys.wallets.vendor(vendorId),
    queryFn: () => walletApi.getVendorWallet(vendorId),
    enabled: Boolean(vendorId),
  });
  const { data: withdrawals = [] } = useQuery({
    queryKey: queryKeys.withdrawals.list({ vendorId }),
    queryFn: () => withdrawalApi.getAll({ vendorId }),
    enabled: Boolean(vendorId),
  });
  const available = wallet?.summary?.availableBalance || 0;

  const submit = useMutation({
    mutationFn: () =>
      withdrawalApi.requestWithdrawal(vendorId, {
        amount: Number(amount),
        payoutMethodId: methodId,
      }),
    onSuccess: () => {
      Alert.alert('Submitted', 'Pending admin approval');
      setAmount('');
      qc.invalidateQueries({ queryKey: queryKeys.withdrawals.all });
      qc.invalidateQueries({ queryKey: queryKeys.wallets.vendor(vendorId) });
    },
    onError: (err) => Alert.alert('Error', err.message),
  });

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={
          <View>
            <Title>Withdrawals</Title>
            <Muted style={{ marginTop: 4 }}>Available {formatBDT(available)}</Muted>
            <Card style={{ marginTop: 12, gap: 8 }}>
              <Muted>Select saved payout method</Muted>
              {methods.map((m) => (
                <Button
                  key={m.id}
                  title={`${m.method} · ${m.accountNumber}`}
                  variant={methodId === m.id ? 'primary' : 'outline'}
                  style={{ height: 40 }}
                  onPress={() => setMethodId(m.id)}
                />
              ))}
              <Input
                placeholder="Amount"
                keyboardType="numeric"
                value={amount}
                onChangeText={setAmount}
              />
              <Button
                title="Submit for admin approval"
                loading={submit.isPending}
                onPress={() => submit.mutate()}
              />
            </Card>
            <Text style={[styles.strong, { marginTop: 16, marginBottom: 8 }]}>History</Text>
          </View>
        }
        data={withdrawals}
        keyExtractor={(w) => w.id}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.strong}>{item.id}</Text>
              <Badge label={item.status} tone="warning" />
            </View>
            <Muted>
              {formatBDT(item.amount)} · {item.method} · {formatDateTime(item.requestedAt)}
            </Muted>
          </Card>
        )}
      />
    </Screen>
  );
};

export const VendorReturnsScreen = () => {
  const { user } = useAuth();
  const vendorId = user?.vendorId || user?.vendorProfile?.id;
  const { data: returns = [] } = useQuery({
    queryKey: queryKeys.returns.list({ vendorId }),
    queryFn: () => returnApi.getAll({ vendorId }),
    enabled: Boolean(vendorId),
  });
  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={<Title style={{ marginBottom: 12 }}>Returns</Title>}
        data={returns}
        keyExtractor={(r) => r.id}
        ListEmptyComponent={<Muted>No returns for your products</Muted>}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 8 }}>
            <Text style={styles.strong}>{item.id}</Text>
            <Badge label={item.status} tone="warning" />
            <Muted>
              {item.orderId} · {formatBDT(item.refundAmount)}
            </Muted>
          </Card>
        )}
      />
    </Screen>
  );
};

const Stat = ({ label, value }) => (
  <Card style={styles.stat}>
    <Muted>{label}</Muted>
    <Text style={styles.strong}>{value}</Text>
  </Card>
);

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 12 },
  stat: { flex: 1, padding: 10 },
  strong: { fontWeight: '700', color: colors.text },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chipBtn: { height: 34, paddingHorizontal: 8 },
});
