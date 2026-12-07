import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { orderApi } from '@/features/orders/order.api';
import { queryKeys } from '@/api/queryKeys';
import { Button, Card, Input, Muted, Screen, Title } from '@/components/ui';
import { formatBDT } from '@/utils/formatters';
import { ROLES } from '@/constants/roles';
import { colors } from '@/theme/colors';

export const CartScreen = ({ navigation }) => {
  const { items, updateQty, removeItem, subtotal, clearCart } = useCart();

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.wrap}>
        <Title>Cart</Title>
        {items.length === 0 ? (
          <Muted style={{ marginTop: 16 }}>Cart is empty</Muted>
        ) : (
          items.map((item) => (
            <Card key={item.key} style={{ marginTop: 10 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Muted>
                {item.variant} · {formatBDT(item.unitPrice)}
              </Muted>
              <View style={styles.qtyRow}>
                <Button
                  title="-"
                  variant="outline"
                  style={styles.qtyBtn}
                  onPress={() => updateQty(item.key, item.quantity - 1)}
                />
                <Text style={styles.qty}>{item.quantity}</Text>
                <Button
                  title="+"
                  variant="outline"
                  style={styles.qtyBtn}
                  onPress={() => updateQty(item.key, item.quantity + 1)}
                />
                <Button
                  title="Remove"
                  variant="danger"
                  style={{ height: 36, marginLeft: 'auto' }}
                  onPress={() => removeItem(item.key)}
                />
              </View>
            </Card>
          ))
        )}
        <Card style={{ marginTop: 14 }}>
          <Text style={styles.total}>Subtotal {formatBDT(subtotal)}</Text>
          <Button
            title="Checkout"
            disabled={!items.length}
            style={{ marginTop: 10 }}
            onPress={() => navigation.navigate('Checkout')}
          />
          {items.length ? (
            <Button title="Clear cart" variant="outline" style={{ marginTop: 8 }} onPress={clearCart} />
          ) : null}
        </Card>
      </ScrollView>
    </Screen>
  );
};

export const CheckoutScreen = ({ navigation }) => {
  const { user, isAuthenticated } = useAuth();
  const { items, vendorGroups, subtotal, clearCart } = useCart();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || 'Dhaka',
    area: 'Uttara',
    addressLine: user?.address || '',
    paymentMethod: 'COD',
    paymentGateway: 'COD',
  });
  const [loading, setLoading] = useState(false);
  const shippingFee = subtotal >= 5000 ? 0 : 80;
  const total = Math.max(0, subtotal + shippingFee);

  const place = async () => {
    if (!isAuthenticated || user?.role !== ROLES.CUSTOMER) {
      Alert.alert('Sign in required', 'Use a customer account to place orders.');
      navigation.navigate('Login');
      return;
    }
    setLoading(true);
    try {
      const order = await orderApi.placeOrder({
        customer: user,
        shippingAddress: form,
        paymentMethod: form.paymentMethod,
        paymentGateway: form.paymentMethod === 'COD' ? 'COD' : form.paymentGateway,
        items,
      });
      clearCart();
      qc.invalidateQueries({ queryKey: queryKeys.orders.all });
      Alert.alert(
        order.paymentStatus === 'FAILED' ? 'Payment failed' : 'Order placed',
        `${order.id} · ${order.paymentStatus}`,
      );
      navigation.replace('OrderConfirmation', { orderId: order.id });
    } catch (err) {
      Alert.alert('Checkout failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <Title>Checkout</Title>
        <Muted style={{ marginTop: 4 }}>
          {vendorGroups.length} seller shipment(s) · same mock order split as web
        </Muted>
        <Card style={{ marginTop: 12 }}>
          {['fullName', 'phone', 'city', 'area', 'addressLine'].map((k) => (
            <View key={k} style={{ marginBottom: 10 }}>
              <Text style={styles.label}>{k}</Text>
              <Input value={form[k]} onChangeText={(v) => setForm((p) => ({ ...p, [k]: v }))} />
            </View>
          ))}
          <View style={styles.payRow}>
            <Button
              title="COD"
              variant={form.paymentMethod === 'COD' ? 'primary' : 'outline'}
              style={{ flex: 1, height: 40 }}
              onPress={() => setForm((p) => ({ ...p, paymentMethod: 'COD', paymentGateway: 'COD' }))}
            />
            <Button
              title="Online"
              variant={form.paymentMethod === 'ONLINE' ? 'primary' : 'outline'}
              style={{ flex: 1, height: 40 }}
              onPress={() =>
                setForm((p) => ({ ...p, paymentMethod: 'ONLINE', paymentGateway: 'SSLCommerz' }))
              }
            />
          </View>
          <Muted style={{ marginTop: 10 }}>
            Subtotal {formatBDT(subtotal)} · Shipping {formatBDT(shippingFee)} · Total{' '}
            {formatBDT(total)}
          </Muted>
          <Button title="Place order" loading={loading} style={{ marginTop: 12 }} onPress={place} />
        </Card>
      </ScrollView>
    </Screen>
  );
};

export const OrderConfirmationScreen = ({ route, navigation }) => {
  const { orderId } = route.params || {};
  return (
    <Screen>
      <View style={[styles.wrap, { flex: 1, justifyContent: 'center' }]}>
        <Title>Order confirmed</Title>
        <Muted style={{ marginTop: 8 }}>{orderId}</Muted>
        <Button
          title="My orders"
          style={{ marginTop: 16 }}
          onPress={() => navigation.navigate('CustomerTabs', { screen: 'Orders' })}
        />
        <Button
          title="Continue shopping"
          variant="outline"
          style={{ marginTop: 10 }}
          onPress={() => navigation.navigate('CustomerTabs', { screen: 'Shop' })}
        />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40 },
  name: { fontWeight: '700', color: colors.text },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  qtyBtn: { width: 40, height: 36 },
  qty: { fontWeight: '700', minWidth: 20, textAlign: 'center' },
  total: { fontSize: 16, fontWeight: '800', color: colors.text },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 4, color: colors.text },
  payRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
});
