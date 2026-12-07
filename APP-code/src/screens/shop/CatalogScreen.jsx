import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { productApi } from '@/features/products/product.api';
import { queryKeys } from '@/api/queryKeys';
import { Badge, Button, Card, Input, Muted, ProductImage, Screen, Title } from '@/components/ui';
import { formatBDT } from '@/utils/formatters';
import { useCart } from '@/context/CartContext';
import { colors } from '@/theme/colors';

export const CatalogScreen = ({ navigation, route }) => {
  const categoryId = route?.params?.categoryId;
  const [search, setSearch] = useState('');
  const { addItem } = useCart();
  const { data: products = [], isLoading } = useQuery({
    queryKey: queryKeys.products.list({ onlyActive: true, categoryId, search }),
    queryFn: () =>
      productApi.getAll({
        onlyActive: true,
        categoryId,
        search: search || undefined,
      }),
  });

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={
          <View style={{ marginBottom: 12 }}>
            <Title>Products</Title>
            <Input
              placeholder="Search products..."
              value={search}
              onChangeText={setSearch}
              style={{ marginTop: 10 }}
            />
            <Muted style={{ marginTop: 8 }}>
              {isLoading ? 'Loading…' : `${products.length} items`}
            </Muted>
          </View>
        }
        data={products}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 10 }}>
            <Pressable
              style={styles.row}
              onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
            >
              <ProductImage uri={item.images?.[0]} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.name} numberOfLines={2}>
                  {item.name}
                </Text>
                <Muted>
                  {item.categoryName}
                  {item.subcategoryName ? ` · ${item.subcategoryName}` : ''}
                </Muted>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>{formatBDT(item.effectivePrice)}</Text>
                  <Badge
                    label={item.stock > 0 ? `${item.stock} stock` : 'Out'}
                    tone={item.stock > 0 ? 'success' : 'danger'}
                  />
                </View>
              </View>
            </Pressable>
            <Button title="Add to cart" style={{ marginTop: 10, height: 40 }} onPress={() => addItem(item, 1)} />
          </Card>
        )}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40 },
  row: { flexDirection: 'row' },
  name: { fontWeight: '700', color: colors.text, fontSize: 14 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  price: { fontWeight: '800', color: colors.text },
});
