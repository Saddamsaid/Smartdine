import { auth, db } from '@/firebase/firebase';
import { FontAwesome, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { format } from 'date-fns';
import * as FileSystem from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface OrderItem {
  dishId: string;
  name: string;
  price: string;
  quantity: number;
  imageUrl?: string;
}

interface Order {
  id: string;
  userId: string;
  restaurantName: string;
  items: OrderItem[];
  totalAmount: number;
  status: string;
  paymentMethod: string;
  createdAt: any;
  paymentReference?: string;
}

const OrderHistoryScreen = () => {
  const navigation = useNavigation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(user => {
      if (!user) {
        navigation.navigate('Login');
        return;
      }
      fetchOrders(user.uid);
    });

    return () => unsubscribe();
  }, [navigation]);

  const fetchOrders = (userId: string) => {
    setLoading(true);
    setError(null);

    const ordersQuery = query(
      collection(db, 'orders'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const ordersData: Order[] = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            userId: data.userId,
            restaurantName: data.restaurantName || 'SmartDine',
            items: data.items || [],
            totalAmount: data.totalAmount || 0,
            status: data.status || 'completed',
            paymentMethod: data.paymentMethod || 'Paystack',
            createdAt: data.createdAt,
            paymentReference: data.paymentReference
          };
        });
        setOrders(ordersData);
        setLoading(false);
      },
      (error) => {
        console.error('Error fetching orders:', error);
        setError('Failed to load orders. Please try again.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return '#10B981';
      case 'cancelled': return '#EF4444';
      case 'processing': return '#3B82F6';
      case 'pending': return '#F59E0B';
      default: return '#6B7280';
    }
  };

  const formatCurrency = (amount: number = 0) => {
    return `Ksh ${amount.toFixed(2)}`;
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Unknown date';
    const date = timestamp.toDate ? timestamp.toDate() : new Date();
    return format(date, 'MMM dd, yyyy - hh:mm a');
  };

  const generateReceiptHTML = (order: Order) => {
    return `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .header { text-align: center; margin-bottom: 20px; }
            .restaurant-name { font-size: 22px; font-weight: bold; }
            .receipt-id { font-size: 16px; margin: 10px 0; }
            .divider { border-top: 1px dashed #000; margin: 15px 0; }
            .item-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
            .total-row { display: flex; justify-content: space-between; margin-top: 10px; }
            .grand-total { font-weight: bold; font-size: 18px; }
            .footer { margin-top: 30px; text-align: center; font-style: italic; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="restaurant-name">${order.restaurantName}</div>
            <div class="receipt-id">Order #${order.id.substring(0, 8)}</div>
            <div>${formatDate(order.createdAt)}</div>
          </div>
          <div class="divider"></div>
          ${order.items.map((item) => `
            <div class="item-row">
              <span>${item.quantity}x ${item.name}</span>
              <span>${formatCurrency(parseFloat(item.price.replace(/[^\d.]/g, '')) * item.quantity)}</span>
            </div>
          `).join('')}
          <div class="divider"></div>
          <div class="total-row grand-total">
            <span>Total:</span>
            <span>${formatCurrency(order.totalAmount)}</span>
          </div>
          <div class="divider"></div>
          <div style="margin-bottom: 15px;">
            <div style="font-weight: bold; margin-bottom: 5px;">Payment Method</div>
            <div>${order.paymentMethod}</div>
            ${order.paymentReference ? `<div style="font-size: 12px; color: #666;">Ref: ${order.paymentReference}</div>` : ''}
          </div>
          <div style="text-align: center; padding: 10px; background-color: ${getStatusColor(order.status)}; color: white; border-radius: 5px;">
            ${order.status}
          </div>
          <div class="footer">Thank you for dining with us!</div>
        </body>
      </html>
    `;
  };

  const handleDownloadReceipt = async () => {
    if (!selectedOrder) return;
    try {
      const html = generateReceiptHTML(selectedOrder);
      const { uri } = await Print.printToFileAsync({ html });
      const newUri = `${FileSystem.documentDirectory}receipt_${selectedOrder.id}.pdf`;
      await FileSystem.copyAsync({ from: uri, to: newUri });
      Alert.alert(
        'Receipt Downloaded',
        'Your receipt has been saved as PDF.',
        [
          { text: 'Share', onPress: () => Sharing.shareAsync(newUri) },
          { text: 'OK', style: 'cancel' }
        ]
      );
    } catch (error) {
      console.error('Download error:', error);
      Alert.alert('Error', 'Failed to download receipt');
    }
  };

  const handleShareReceipt = async () => {
    if (!selectedOrder) return;
    try {
      const html = generateReceiptHTML(selectedOrder);
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert('Error', 'Failed to share receipt');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B6B" />
        <Text style={styles.loadingText}>Loading your orders...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <MaterialIcons name="error-outline" size={50} color="#EF4444" />
        <Text style={styles.errorText}>Error loading orders</Text>
        <Text style={styles.errorSubtext}>{error}</Text>
        <TouchableOpacity 
          style={styles.retryButton}
          onPress={() => auth.currentUser && fetchOrders(auth.currentUser.uid)}
        >
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (orders.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <MaterialIcons name="receipt" size={50} color="#9CA3AF" />
        <Text style={styles.emptyText}>No orders found</Text>
        <Text style={styles.emptySubtext}>Your order history will appear here</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {orders.map((order) => (
          <TouchableOpacity
            key={order.id}
            style={styles.orderCard}
            onPress={() => {
              setSelectedOrder(order);
              setShowReceiptModal(true);
            }}
          >
            <View style={styles.orderHeader}>
              <View>
                <Text style={styles.orderId}>Order #{order.id.substring(0, 8)}</Text>
                <Text style={styles.orderDate}>{formatDate(order.createdAt)}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
                <Text style={styles.statusText}>{order.status}</Text>
              </View>
            </View>
            <View style={styles.restaurantInfo}>
              <MaterialIcons name="restaurant" size={20} color="#6B7280" />
              <Text style={styles.restaurantName}>{order.restaurantName}</Text>
            </View>
            <View style={styles.orderItems}>
              {order.items.slice(0, 2).map((item, index) => (
                <Text key={index} style={styles.itemText}>
                  {item.quantity}x {item.name}
                </Text>
              ))}
              {order.items.length > 2 && (
                <Text style={styles.moreItemsText}>+{order.items.length - 2} more items</Text>
              )}
            </View>
            <View style={styles.orderFooter}>
              <Text style={styles.totalText}>Total: {formatCurrency(order.totalAmount)}</Text>
              <MaterialIcons name="chevron-right" size={24} color="#9CA3AF" />
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Receipt Modal */}
      <Modal
        animationType="slide"
        transparent={false}
        visible={showReceiptModal}
        onRequestClose={() => setShowReceiptModal(false)}
      >
        {selectedOrder && (
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowReceiptModal(false)}>
                <Ionicons name="close" size={28} color="#6B7280" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Order Receipt</Text>
              <TouchableOpacity onPress={handleDownloadReceipt}>
                <FontAwesome name="download" size={24} color="#FF6B6B" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.receiptContainer}>
              <View style={styles.receiptHeader}>
                <Text style={styles.restaurantNameLarge}>{selectedOrder.restaurantName}</Text>
                <Text style={styles.receiptId}>Order #{selectedOrder.id.substring(0, 8)}</Text>
                <Text style={styles.receiptDate}>{formatDate(selectedOrder.createdAt)}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.itemsList}>
                {selectedOrder.items.map((item, index) => (
                  <View key={index} style={styles.itemRow}>
                    <Text style={styles.itemName}>
                      {item.quantity}x {item.name}
                    </Text>
                    <Text style={styles.itemPrice}>
                      {formatCurrency(parseFloat(item.price.replace(/[^\d.]/g, '')) * item.quantity)}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={styles.divider} />
              <View style={styles.totalsSection}>
                <View style={[styles.totalRow, styles.grandTotal]}>
                  <Text style={styles.grandTotalLabel}>Total</Text>
                  <Text style={styles.grandTotalValue}>{formatCurrency(selectedOrder.totalAmount)}</Text>
                </View>
              </View>
              <View style={styles.paymentMethod}>
                <Text style={styles.paymentTitle}>Payment Method</Text>
                <View style={styles.paymentCard}>
                  <MaterialIcons name="credit-card" size={20} color="#6B7280" />
                  <Text style={styles.paymentText}>{selectedOrder.paymentMethod}</Text>
                </View>
                {selectedOrder.paymentReference && (
                  <Text style={styles.paymentReference}>Reference: {selectedOrder.paymentReference}</Text>
                )}
              </View>
              <View style={styles.statusContainer}>
                <View style={[
                  styles.statusBadgeLarge,
                  { backgroundColor: getStatusColor(selectedOrder.status) },
                ]}>
                  <Text style={styles.statusTextLarge}>{selectedOrder.status}</Text>
                </View>
              </View>
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.actionButton, styles.shareButton]}
                onPress={handleShareReceipt}
              >
                <MaterialIcons name="share" size={20} color="#3B82F6" />
                <Text style={[styles.actionButtonText, { color: '#3B82F6' }]}>Share</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.printButton]}
                onPress={handleDownloadReceipt}
              >
                <FontAwesome name="download" size={20} color="#FFF" />
                <Text style={[styles.actionButtonText, { color: '#FFF' }]}>Download</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF5F5',
  },
  scrollContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF5F5',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF5F5',
    padding: 20,
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  errorSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#FF6B6B',
    borderRadius: 25,
  },
  retryButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFF5F5',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  orderCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  orderId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  orderDate: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFF',
  },
  restaurantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  restaurantName: {
    fontSize: 15,
    color: '#333',
    marginLeft: 8,
  },
  orderItems: {
    marginBottom: 12,
  },
  itemText: {
    fontSize: 14,
    color: '#555',
    marginBottom: 4,
  },
  moreItemsText: {
    fontSize: 13,
    color: '#999',
    fontStyle: 'italic',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#EEE',
    paddingTop: 12,
  },
  totalText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  receiptContainer: {
    flex: 1,
    padding: 20,
  },
  receiptHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  restaurantNameLarge: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  receiptId: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  receiptDate: {
    fontSize: 14,
    color: '#666',
  },
  divider: {
    height: 1,
    backgroundColor: '#EEE',
    marginVertical: 16,
  },
  itemsList: {
    marginBottom: 16,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  itemName: {
    fontSize: 16,
    color: '#555',
    flex: 2,
  },
  itemPrice: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  totalsSection: {
    marginBottom: 24,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  grandTotal: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
  },
  grandTotalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  grandTotalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  paymentMethod: {
    marginBottom: 24,
  },
  paymentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
  },
  paymentText: {
    fontSize: 16,
    color: '#555',
    marginLeft: 8,
  },
  paymentReference: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  statusContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  statusBadgeLarge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusTextLarge: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFF',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 8,
  },
  shareButton: {
    backgroundColor: '#F0F8FF',
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  printButton: {
    backgroundColor: '#FF6B6B',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default OrderHistoryScreen;