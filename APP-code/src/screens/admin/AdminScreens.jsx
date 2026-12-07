import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { orderApi } from '@/features/orders/order.api';
import { vendorApi } from '@/features/vendors/vendor.api';
import { withdrawalApi } from '@/features/withdrawals/withdrawal.api';
import { returnApi } from '@/features/returns/return.api';
import { disputeApi } from '@/features/disputes/dispute.api';
import { queryKeys } from '@/api/queryKeys';
import { Badge, Button, Card, Muted, Screen, Title } from '@/components/ui';
import { formatBDT } from '@/utils/formatters';
import { DISPUTE_STATUS, VENDOR_STATUS, WITHDRAWAL_STATUS } from '@/constants/orderStatus';
import { colors } from '@/theme/colors';

export const AdminHomeScreen = ({ navigation }) => {
  const { user, logout, resetDemo } = useAuth();
  return (
    <Screen>
      <View style={styles.wrap}>
        <Title>{user?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin'}</Title>
        <Muted style={{ marginTop: 4 }}>{user?.email}</Muted>
        <Card style={{ marginTop: 14, gap: 8 }}>
          <Button title="Orders" onPress={() => navigation.navigate('Orders')} />
          <Button title="Vendors" variant="outline" onPress={() => navigation.navigate('Vendors')} />
          <Button title="Withdrawals" variant="outline" onPress={() => navigation.navigate('Withdrawals')} />
          <Button title="Returns" variant="outline" onPress={() => navigation.navigate('Returns')} />
          <Button title="Disputes" variant="outline" onPress={() => navigation.navigate('Disputes')} />
          <Button title="Logout" variant="danger" onPress={logout} />
          <Button title="Reset demo" variant="outline" onPress={resetDemo} />
        </Card>
      </View>
    </Screen>
  );
};

export const AdminOrdersScreen = () => {
  const { data: orders = [] } = useQuery({
    queryKey: queryKeys.orders.list({}),
    queryFn: () => orderApi.getAllOrders({}),
  });
  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={<Title style={{ marginBottom: 12 }}>All orders</Title>}
        data={orders}
        keyExtractor={(o) => o.id}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.strong}>{item.id}</Text>
              <Badge label={item.status} tone="info" />
            </View>
            <Muted>
              {item.customerName} · {formatBDT(item.totalAmount)} · {item.paymentMethod}/
              {item.paymentStatus}
            </Muted>
          </Card>
        )}
      />
    </Screen>
  );
};

export const AdminVendorsScreen = () => {
  const qc = useQueryClient();
  const { data: vendors = [] } = useQuery({
    queryKey: queryKeys.vendors.all,
    queryFn: () => vendorApi.getAll({}),
  });

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={<Title style={{ marginBottom: 12 }}>Vendors</Title>}
        data={vendors}
        keyExtractor={(v) => v.id}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.strong}>{item.storeName}</Text>
              <Badge
                label={item.status}
                tone={item.status === 'APPROVED' ? 'success' : 'warning'}
              />
            </View>
            <Muted>
              {item.ownerName} · {item.city}
            </Muted>
            <View style={styles.rowWrap}>
              {item.status === VENDOR_STATUS.PENDING ? (
                <>
                  <Button
                    title="Approve"
                    style={styles.small}
                    onPress={async () => {
                      await vendorApi.updateStatus(item.id, VENDOR_STATUS.APPROVED);
                      qc.invalidateQueries({ queryKey: queryKeys.vendors.all });
                    }}
                  />
                  <Button
                    title="Reject"
                    variant="danger"
                    style={styles.small}
                    onPress={async () => {
                      await vendorApi.updateStatus(item.id, VENDOR_STATUS.REJECTED, 'Rejected');
                      qc.invalidateQueries({ queryKey: queryKeys.vendors.all });
                    }}
                  />
                </>
              ) : item.status === VENDOR_STATUS.APPROVED ? (
                <Button
                  title="Suspend"
                  variant="danger"
                  style={styles.small}
                  onPress={async () => {
                    await vendorApi.updateStatus(item.id, VENDOR_STATUS.SUSPENDED, 'Suspended');
                    qc.invalidateQueries({ queryKey: queryKeys.vendors.all });
                  }}
                />
              ) : (
                <Button
                  title="Reactivate"
                  style={styles.small}
                  onPress={async () => {
                    await vendorApi.updateStatus(item.id, VENDOR_STATUS.APPROVED);
                    qc.invalidateQueries({ queryKey: queryKeys.vendors.all });
                  }}
                />
              )}
            </View>
          </Card>
        )}
      />
    </Screen>
  );
};

export const AdminWithdrawalsScreen = () => {
  const qc = useQueryClient();
  const { data: withdrawals = [] } = useQuery({
    queryKey: queryKeys.withdrawals.list({}),
    queryFn: () => withdrawalApi.getAll({}),
  });

  const advance = async (w, next) => {
    try {
      await withdrawalApi.updateStatus(w.id, next, `Moved to ${next}`);
      qc.invalidateQueries({ queryKey: queryKeys.withdrawals.all });
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={<Title style={{ marginBottom: 12 }}>Withdrawals</Title>}
        data={withdrawals}
        keyExtractor={(w) => w.id}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.strong}>{item.id}</Text>
              <Badge label={item.status} tone="warning" />
            </View>
            <Muted>
              {item.vendorName} · {formatBDT(item.amount)} via {item.method}
            </Muted>
            <Muted>{item.accountNumber} ({item.accountName})</Muted>
            <View style={styles.rowWrap}>
              {item.status === WITHDRAWAL_STATUS.PENDING ? (
                <Button title="Approve" style={styles.small} onPress={() => advance(item, WITHDRAWAL_STATUS.APPROVED)} />
              ) : null}
              {item.status === WITHDRAWAL_STATUS.APPROVED ? (
                <Button title="Processing" style={styles.small} onPress={() => advance(item, WITHDRAWAL_STATUS.PROCESSING)} />
              ) : null}
              {[WITHDRAWAL_STATUS.APPROVED, WITHDRAWAL_STATUS.PROCESSING].includes(item.status) ? (
                <Button title="Complete" style={styles.small} onPress={() => advance(item, WITHDRAWAL_STATUS.COMPLETED)} />
              ) : null}
              {[WITHDRAWAL_STATUS.PENDING, WITHDRAWAL_STATUS.APPROVED].includes(item.status) ? (
                <Button title="Reject" variant="danger" style={styles.small} onPress={() => advance(item, WITHDRAWAL_STATUS.REJECTED)} />
              ) : null}
            </View>
          </Card>
        )}
      />
    </Screen>
  );
};

export const AdminReturnsScreen = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data: returns = [] } = useQuery({
    queryKey: queryKeys.returns.list({}),
    queryFn: () => returnApi.getAll({}),
  });

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={<Title style={{ marginBottom: 12 }}>Returns</Title>}
        data={returns}
        keyExtractor={(r) => r.id}
        ListEmptyComponent={<Muted>No returns</Muted>}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.strong}>{item.id}</Text>
              <Badge label={item.status} tone="warning" />
            </View>
            <Muted>
              {item.orderId} · {formatBDT(item.refundAmount)}
            </Muted>
            {item.status === 'RETURN_REQUESTED' ? (
              <View style={styles.rowWrap}>
                <Button
                  title="Approve"
                  style={styles.small}
                  onPress={async () => {
                    await returnApi.approve(item.id, { actor: user });
                    qc.invalidateQueries({ queryKey: queryKeys.returns.all });
                  }}
                />
                <Button
                  title="Reject"
                  variant="danger"
                  style={styles.small}
                  onPress={async () => {
                    await returnApi.reject(item.id, { actor: user, reason: 'Rejected by admin' });
                    qc.invalidateQueries({ queryKey: queryKeys.returns.all });
                  }}
                />
              </View>
            ) : null}
          </Card>
        )}
      />
    </Screen>
  );
};

export const AdminDisputesScreen = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data: disputes = [] } = useQuery({
    queryKey: queryKeys.disputes.list({}),
    queryFn: () => disputeApi.getAll({}),
  });

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={<Title style={{ marginBottom: 12 }}>Disputes</Title>}
        data={disputes}
        keyExtractor={(d) => d.id}
        ListEmptyComponent={<Muted>No disputes</Muted>}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.strong}>{item.id}</Text>
              <Badge label={item.status} tone="warning" />
            </View>
            <Muted>
              {item.orderId} / {item.suborderId} · {item.reason}
            </Muted>
            {[DISPUTE_STATUS.OPEN, DISPUTE_STATUS.IN_REVIEW].includes(item.status) ? (
              <View style={styles.rowWrap}>
                <Button
                  title="Resolve"
                  style={styles.small}
                  onPress={async () => {
                    await disputeApi.updateStatus(item.id, {
                      actor: user,
                      status: DISPUTE_STATUS.RESOLVED,
                      note: 'Resolved',
                    });
                    qc.invalidateQueries({ queryKey: queryKeys.disputes.all });
                  }}
                />
                <Button
                  title="Reject"
                  variant="danger"
                  style={styles.small}
                  onPress={async () => {
                    await disputeApi.updateStatus(item.id, {
                      actor: user,
                      status: DISPUTE_STATUS.REJECTED,
                      note: 'Rejected',
                    });
                    qc.invalidateQueries({ queryKey: queryKeys.disputes.all });
                  }}
                />
              </View>
            ) : null}
          </Card>
        )}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40 },
  strong: { fontWeight: '700', color: colors.text },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  small: { height: 36, paddingHorizontal: 10 },
});
