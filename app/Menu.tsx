import { auth, db, storage } from '@/firebase/firebase';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { collection, doc, getDoc, getDocs, orderBy, query, setDoc, where } from 'firebase/firestore';
import { getDownloadURL, ref } from 'firebase/storage';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import Toast from 'react-native-toast-message';

const MenuScreen = () => {
  const navigation = useNavigation();
  const [menuItems, setMenuItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [activeCategory, setActiveCategory] = useState('Popular');
  const [activeTab, setActiveTab] = useState('DETAILS');
  const [quantity, setQuantity] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [orders, setOrders] = useState([]);

  // Fetch user data including favorites and orders
  const fetchUserData = async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      // Fetch favorites
      const favQuery = query(collection(db, "favorites"), where("userId", "==", userId));
      const favSnapshot = await getDocs(favQuery);
      const userFavorites = favSnapshot.docs.map(doc => doc.data().menuItemId);
      setFavorites(userFavorites);

      // Fetch orders
      const ordersQuery = query(
        collection(db, "orders"),
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
      );
      const ordersSnapshot = await getDocs(ordersQuery);
      const userOrders = ordersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setOrders(userOrders);
    } catch (err) {
      console.error('Error fetching user data:', err);
    }
  };

  // Fetch menu items
  const fetchMenuItems = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const q = query(collection(db, 'menuItems'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      
      const categories = {};
      
      const itemsProcessing = querySnapshot.docs.map(async (doc) => {
        const item = doc.data();
        const itemId = doc.id;
        
        let imageUrl = null;
        if (item.imagePath) {
          try {
            const imageRef = ref(storage, item.imagePath);
            imageUrl = await getDownloadURL(imageRef);
          } catch (error) {
            console.error('Error fetching image URL:', error);
            imageUrl = 'https://via.placeholder.com/150';
          }
        } else if (item.imageUrl) {
          imageUrl = item.imageUrl;
        }
        
        const categoryName = item.category || 'Uncategorized';
        const isFavorite = favorites.includes(itemId);
        
        if (!categories[categoryName]) {
          categories[categoryName] = {
            id: categoryName.toLowerCase().replace(' ', '-'),
            category: categoryName,
            items: []
          };
        }
        
        categories[categoryName].items.push({
          id: itemId,
          name: item.name,
          description: item.description,
          price: item.price || 'Ksh 0',
          rating: item.rating || '4.5',
          delivery: item.delivery || '10-15 min',
          prepTime: item.prepTime || 'Prep time: 15 min',
          category: categoryName,
          isFavorite,
          imageUrl
        });
      });
      
      await Promise.all(itemsProcessing);
      
      const menuData = Object.values(categories);
      setMenuItems(menuData);
      
      if (menuData.length > 0) {
        setActiveCategory(menuData[0].category);
      }
    } catch (err) {
      console.error('Error fetching menu items:', err);
      setError('Failed to load menu. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();
  }, []);

  useEffect(() => {
    if (favorites.length > 0 || favorites.length === 0) {
      fetchMenuItems();
    }
  }, [favorites]);

  // Toggle favorite item
  const toggleFavorite = async (item) => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) {
        alert("You must be logged in to add favorites");
        return;
      }

      const favoriteId = `${userId}_${item.id}`;
      const favoriteItemRef = doc(db, "favorites", favoriteId);
      const docSnap = await getDoc(favoriteItemRef);

      if (docSnap.exists()) {
        await deleteDoc(favoriteItemRef);
        showToast("Removed from Favorites", `${item.name} has been removed.`, "info");
        setFavorites(prev => prev.filter(favId => favId !== item.id));
      } else {
        await setDoc(favoriteItemRef, {
          userId: userId,
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          imageUrl: item.imageUrl,
          description: item.description,
          category: item.category,
          addedAt: new Date()
        });
        showToast("Added to Favorites", `${item.name} has been added.`);
        setFavorites(prev => [...prev, item.id]);
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
      showToast("Error", "Unable to update favorites", "error");
    }
  };

  // Paystack Payment Component
  const PaystackPayment = ({ amount, email, onSuccess, onError, selectedItem, quantity, userId }) => {
    const handlePay = async () => {
      try {
        setProcessingPayment(true);

        // Create order document
        const orderRef = doc(collection(db, "orders"));
        const orderData = {
          userId,
          restaurantName: "SmartDine",
          items: [
            {
              dishId: selectedItem.id,
              name: selectedItem.name,
              price: selectedItem.price,
              imageUrl: selectedItem.imageUrl,
              quantity: quantity
            }
          ],
          totalAmount: amount / 100, // Store in KSH
          status: "pending",
          paymentMethod: "Paystack",
          createdAt: new Date(),
        };
        
        await setDoc(orderRef, orderData);
        const orderId = orderRef.id;

        // Open Paystack checkout
        const callbackUrl = Linking.createURL("/payment-callback");
        const paystackUrl = `https://paystack.shop/pay/smartdine?amount=${Math.round(amount / 100)}&email=${email}&currency=KES&callback_url=${encodeURIComponent(callbackUrl)}&metadata=${encodeURIComponent(JSON.stringify({ orderId }))}`;

        const result = await WebBrowser.openAuthSessionAsync(paystackUrl, callbackUrl);

        if (result.type === "success" && result.url) {
          const queryParams = new URLSearchParams(result.url.split("?")[1]);
          const reference = queryParams.get("reference");
          if (reference) {
            onSuccess(reference, orderId);
          } else {
            onError("Payment reference not found");
          }
        } else if (result.type === "dismiss") {
          onError("Payment cancelled");
        } else {
          onError("Payment failed");
        }
      } catch (error) {
        console.error("Payment error:", error);
        onError(error.message);
      } finally {
        setProcessingPayment(false);
      }
    };

    return (
      <TouchableOpacity 
        style={styles.payNowButton}
        onPress={handlePay}
        disabled={processingPayment}
      >
        {processingPayment ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <>
            <Text style={styles.payButtonText}>Pay Now</Text>
            <Text style={styles.payButtonAmount}>KSH {Math.round(amount / 100)}</Text>
          </>
        )}
      </TouchableOpacity>
    );
  };

  // Verify Paystack payment
  const verifyPayment = async (reference) => {
    try {
      setProcessingPayment(true);

      const response = await fetch(`http://192.168.0.102:3000/paystack/verify/${reference}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Server responded with status: ${response.status}`);
      }

      const data = await response.json();

      if (data?.data?.status === "success") {
        setPaymentSuccess(true);
        showToast("Payment Successful", "Your order has been placed successfully");
      } else {
        showToast("Payment Failed", "Please try again", "error");
      }
    } catch (error) {
      console.error("Payment verification failed:", error);
      showToast("Verification Error", "Please check your payment status", "error");
    }
  };

  // Handle Paystack redirect
  useEffect(() => {
    const handleUrl = ({ url }) => {
      try {
        if (url && url.includes('payment-complete')) {
          const queryParams = new URLSearchParams(url.split('?')[1]);
          const reference = queryParams.get('reference');

          if (reference) {
            verifyPayment(reference);
          } else {
            showToast("Payment Error", "No payment reference found", "error");
          }
        }
      } catch (error) {
        console.error("Error handling Paystack redirect:", error);
        showToast("Redirect Error", "Unable to process payment", "error");
      }
    };

    const subscription = Linking.addEventListener('url', handleUrl);

    return () => {
      subscription.remove();
    };
  }, []);

  // Show toast notification
  const showToast = (title, message, type = 'success') => {
    Toast.show({
      type: type,
      text1: title,
      text2: message,
      position: 'bottom',
      visibilityTime: 2000,
    });
  };

  // Search functionality
  const allMenuItems = menuItems.flatMap(category => category.items);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const query = searchQuery.toLowerCase();
    
    const results = allMenuItems.filter(item => {
      const name = item?.name?.toLowerCase() || '';
      const description = item?.description?.toLowerCase() || '';
      const category = item?.category?.toLowerCase() || '';
      
      return (
        name.includes(query) ||
        description.includes(query) ||
        category.includes(query)
      );
    });
    
    setSearchResults(results);
  }, [searchQuery]);

  // Item details and payment handlers
  const openItemDetails = (item) => {
    setSelectedItem(item);
    setModalVisible(true);
    setQuantity(1);
  };

  const handleAddToOrder = () => {
    setModalVisible(false);
    setPaymentModalVisible(true);
  };

  const filteredItems = isSearching 
    ? searchResults 
    : menuItems.find(cat => cat.category === activeCategory)?.items || [];

  const increaseQuantity = () => setQuantity(prev => prev + 1);
  const decreaseQuantity = () => setQuantity(prev => (prev > 1 ? prev - 1 : 1));

  const clearSearch = () => {
    setSearchQuery('');
    setIsSearching(false);
  };

  const totalPrice = selectedItem
    ? (parseFloat(selectedItem.price.replace(/[^\d.]/g, '')) * quantity)
    : 0;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B6B" />
        <Text style={styles.loadingText}>Loading menu...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="sad-outline" size={48} color="#FF6B6B" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity 
          style={styles.retryButton}
          onPress={() => navigation.replace('MenuScreen')}
        >
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerContainer}>
          <Text style={styles.header}>SmartDine Menu</Text>
          <TouchableOpacity 
            style={styles.searchButton}
            onPress={() => setIsSearching(true)}
          >
            <MaterialIcons name="search" size={24} color="#FF6B6B" />
          </TouchableOpacity>
        </View>
        
        {isSearching && (
          <View style={styles.searchContainer}>
            <MaterialIcons name="search" size={24} color="#666" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search for food, drinks..."
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus={true}
              autoCorrect={false}
              autoCapitalize="none"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={clearSearch}>
                <Ionicons name="close-circle" size={20} color="#999" />
              </TouchableOpacity>
            )}
          </View>
        )}

        {!isSearching && menuItems.length > 0 && (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryContainer}
          >
            {menuItems.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryTab,
                  activeCategory === category.category && styles.activeCategoryTab
                ]}
                onPress={() => setActiveCategory(category.category)}
              >
                <Text style={[
                  styles.categoryText,
                  activeCategory === category.category && styles.activeCategoryText
                ]}>
                  {category.category}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {isSearching && searchResults.length > 0 && (
          <Text style={styles.searchResultsHeader}>
            {searchResults.length} results for "{searchQuery}"
          </Text>
        )}

        {isSearching && searchQuery.length > 0 && searchResults.length === 0 && (
          <View style={styles.noResultsContainer}>
            <Ionicons name="search-outline" size={48} color="#999" />
            <Text style={styles.noResultsText}>No results found for "{searchQuery}"</Text>
            <Text style={styles.noResultsSubtext}>Try different keywords</Text>
            <TouchableOpacity style={styles.clearSearchButton} onPress={clearSearch}>
              <Text style={styles.clearSearchButtonText}>Clear Search</Text>
            </TouchableOpacity>
          </View>
        )}

        {filteredItems.length > 0 ? (
          <FlatList
            data={filteredItems}
            renderItem={({ item }) => (
              <TouchableOpacity 
                style={styles.itemCard}
                onPress={() => openItemDetails(item)}
              >
                <Image 
                  source={{ uri: item.imageUrl || 'https://via.placeholder.com/150' }} 
                  style={styles.itemImage}
                />
                <View style={styles.itemContent}>
                  <View style={styles.priceFavoriteRow}>
                    <Text style={styles.itemPrice}>{item.price}</Text>
                    <TouchableOpacity onPress={(e) => {
                      e.stopPropagation();
                      toggleFavorite(item);
                    }}>
                      <Ionicons 
                        name={item.isFavorite ? "heart" : "heart-outline"} 
                        size={20} 
                        color={item.isFavorite ? "#FF6B6B" : "#666"} 
                      />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemDescription} numberOfLines={2}>{item.description}</Text>
                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={14} color="#FFD700" />
                    <Text style={styles.ratingText}>{item.rating}</Text>
                    <Text style={styles.deliveryText}>• {item.delivery}</Text>
                  </View>
                  <Text style={styles.prepTime}>{item.prepTime}</Text>
                </View>
              </TouchableOpacity>
            )}
            keyExtractor={item => item.id}
            scrollEnabled={false}
            contentContainerStyle={styles.itemsContainer}
          />
        ) : !isSearching && (
          <View style={styles.emptyCategoryContainer}>
            <Ionicons name="fast-food-outline" size={48} color="#999" />
            <Text style={styles.emptyCategoryText}>No items found in this category</Text>
          </View>
        )}
      </ScrollView>

      {/* Item Details Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            {selectedItem && (
              <>
                <Image 
                  source={{ uri: selectedItem.imageUrl || 'https://via.placeholder.com/150' }} 
                  style={styles.modalImage}
                />
                
                <TouchableOpacity 
                  style={styles.closeButton}
                  onPress={() => setModalVisible(false)}
                >
                  <Ionicons name="close" size={24} color="#FFF" />
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.favoriteButton}
                  onPress={() => toggleFavorite(selectedItem)}
                >
                  <Ionicons 
                    name={selectedItem.isFavorite ? "heart" : "heart-outline"} 
                    size={28} 
                    color={selectedItem.isFavorite ? "#FF6B6B" : "#FFF"} 
                  />
                </TouchableOpacity>
                
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{selectedItem.name}</Text>
                  <Text style={styles.modalPrice}>{selectedItem.price}</Text>
                </View>
                
                <View style={styles.infoRow}>
                  <View style={styles.infoItem}>
                    <Ionicons name="star" size={16} color="#FFD700" />
                    <Text style={styles.infoText}>{selectedItem.rating}</Text>
                  </View>
                  <View style={styles.infoItem}>
                    <Ionicons name="time-outline" size={16} color="#666" />
                    <Text style={styles.infoText}>{selectedItem.delivery}</Text>
                  </View>
                  <View style={styles.infoItem}>
                    <Ionicons name="fast-food-outline" size={16} color="#666" />
                    <Text style={styles.infoText}>{selectedItem.prepTime}</Text>
                  </View>
                </View>
                
                <View style={styles.tabs}>
                  <TouchableOpacity 
                    style={[styles.tab, activeTab === 'DETAILS' && styles.activeTab]}
                    onPress={() => setActiveTab('DETAILS')}
                  >
                    <Text style={[styles.tabText, activeTab === 'DETAILS' && styles.activeTabText]}>Details</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.tab, activeTab === 'REVIEWS' && styles.activeTab]}
                    onPress={() => setActiveTab('REVIEWS')}
                  >
                    <Text style={[styles.tabText, activeTab === 'REVIEWS' && styles.activeTabText]}>Reviews</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.tab, activeTab === 'NUTRITION' && styles.activeTab]}
                    onPress={() => setActiveTab('NUTRITION')}
                  >
                    <Text style={[styles.tabText, activeTab === 'NUTRITION' && styles.activeTabText]}>Nutrition</Text>
                  </TouchableOpacity>
                </View>
                
                {activeTab === 'DETAILS' && (
                  <ScrollView style={styles.modalDescription}>
                    <Text style={styles.descriptionText}>{selectedItem.description}</Text>
                    <View style={styles.ratingContainer}>
                      <View style={styles.ratingBadge}>
                        <Ionicons name="star" size={14} color="#FFD700" />
                        <Text style={{ marginLeft: 5 }}>{selectedItem.rating}</Text>
                      </View>
                      <Text style={styles.reviewText}>Based on 120 reviews</Text>
                    </View>
                  </ScrollView>
                )}
                
                {activeTab === 'REVIEWS' && (
                  <ScrollView style={styles.reviewsContainer}>
                    <View style={styles.reviewItem}>
                      <View style={styles.reviewHeader}>
                        <Text style={styles.reviewName}>John D.</Text>
                        <View style={styles.reviewRating}>
                          <Ionicons name="star" size={14} color="#FFD700" />
                          <Text style={styles.reviewRatingText}>5.0</Text>
                        </View>
                      </View>
                      <Text style={styles.reviewContent}>This is one of the best dishes I've ever had! Highly recommend.</Text>
                      <Text style={styles.reviewDate}>2 days ago</Text>
                    </View>
                    
                    <View style={styles.reviewItem}>
                      <View style={styles.reviewHeader}>
                        <Text style={styles.reviewName}>Sarah M.</Text>
                        <View style={styles.reviewRating}>
                          <Ionicons name="star" size={14} color="#FFD700" />
                          <Text style={styles.reviewRatingText}>4.5</Text>
                        </View>
                      </View>
                      <Text style={styles.reviewContent}>Very tasty but a bit too spicy for my liking.</Text>
                      <Text style={styles.reviewDate}>1 week ago</Text>
                    </View>
                  </ScrollView>
                )}
                
                {activeTab === 'NUTRITION' && (
                  <ScrollView style={styles.nutritionContainer}>
                    <View style={styles.nutritionItem}>
                      <Text style={styles.nutritionLabel}>Calories</Text>
                      <Text style={styles.nutritionValue}>450 kcal</Text>
                    </View>
                    <View style={styles.nutritionItem}>
                      <Text style={styles.nutritionLabel}>Protein</Text>
                      <Text style={styles.nutritionValue}>25g</Text>
                    </View>
                    <View style={styles.nutritionItem}>
                      <Text style={styles.nutritionLabel}>Carbs</Text>
                      <Text style={styles.nutritionValue}>45g</Text>
                    </View>
                    <View style={styles.nutritionItem}>
                      <Text style={styles.nutritionLabel}>Fat</Text>
                      <Text style={styles.nutritionValue}>15g</Text>
                    </View>
                    <Text style={styles.nutritionNote}>*Nutrition information is approximate and may vary</Text>
                  </ScrollView>
                )}
                
                <View style={styles.quantityContainer}>
                  <TouchableOpacity 
                    style={styles.quantityButton} 
                    onPress={decreaseQuantity}
                  >
                    <Ionicons name="remove" size={20} color="#FF6B6B" />
                  </TouchableOpacity>
                  <Text style={styles.quantityText}>{quantity}</Text>
                  <TouchableOpacity 
                    style={styles.quantityButton} 
                    onPress={increaseQuantity}
                  >
                    <Ionicons name="add" size={20} color="#FF6B6B" />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.addButton}
                    onPress={handleAddToOrder}
                  >
                    <Text style={styles.addButtonText}>Add to Order</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Payment Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={paymentModalVisible}
        onRequestClose={() => setPaymentModalVisible(false)}
      >
        <View style={styles.centeredModalContainer}>
          <View style={styles.floatingPaymentModal}>
            <View style={styles.orderSummary}>
              <Text style={styles.summaryTitle}>Order Summary</Text>
              
              <View style={styles.orderRow}>
                <Text style={styles.orderLabel}>Item</Text>
                <Text style={styles.orderValue}>{selectedItem?.name}</Text>
              </View>
              
              <View style={styles.orderRow}>
                <Text style={styles.orderLabel}>Quantity</Text>
                <Text style={styles.orderValue}>{quantity}</Text>
              </View>
              
              <View style={styles.orderRow}>
                <Text style={styles.orderLabel}>Unit Price</Text>
                <Text style={styles.orderValue}>{selectedItem?.price}</Text>
              </View>
              
              <View style={styles.totalRow}>
                <Text style={styles.totalText}>Total</Text>
                <Text style={styles.totalPrice}>Ksh {totalPrice.toFixed(2)}</Text>
              </View>
            </View>
            
            <View style={styles.paymentOptions}>
              <Text style={styles.paymentTitle}>Payment Method</Text>
              
              <TouchableOpacity style={styles.paymentMethod}>
                <View style={styles.methodIcon}>
                  <Ionicons name="card-outline" size={24} color="#FF6B6B" />
                </View>
                <View style={styles.methodDetails}>
                  <Text style={styles.methodName}>Pay with Paystack</Text>
                  <Text style={styles.methodDescription}>Secure online payments</Text>
                </View>
              </TouchableOpacity>
            </View>
            
            <PaystackPayment 
              amount={totalPrice * 100}
              email="customer@example.com"
              selectedItem={selectedItem}
              quantity={quantity}
              userId={auth.currentUser?.uid || 'guest'}
              onSuccess={async (reference, orderId) => {
                try {
                  setProcessingPayment(true);
                  
                  // Verify the payment
                  await verifyPayment(reference);
                  
                  // Update the order status
                  const orderRef = doc(db, "orders", orderId);
                  await setDoc(orderRef, {
                    status: "completed",
                    paymentStatus: "paid",
                    paymentReference: reference,
                    updatedAt: new Date()
                  }, { merge: true });

                  // Refresh orders
                  await fetchUserData();
                  
                  setPaymentSuccess(true);
                  showToast("Payment Successful", "Your order has been placed successfully");

                  setTimeout(() => {
                    setProcessingPayment(false);
                    setPaymentModalVisible(false);
                    setPaymentSuccess(false);
                  }, 2000);
                } catch (error) {
                  console.error("Error updating order:", error);
                  showToast("Payment Error", "Payment verification failed", "error");
                  setProcessingPayment(false);
                }
              }}
              onError={(error) => {
                showToast("Payment Error", error || "Payment failed", "error");
                setProcessingPayment(false);
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Processing Payment Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={processingPayment}
      >
        <View style={styles.processingModal}>
          {paymentSuccess ? (
            <>
              <Ionicons name="checkmark-circle" size={60} color="#4CAF50" />
              <Text style={styles.processingText}>Payment Successful!</Text>
            </>
          ) : (
            <>
              <ActivityIndicator size="large" color="#FF6B6B" />
              <Text style={styles.processingText}>Processing Payment...</Text>
            </>
          )}
        </View>
      </Modal>
      
      <Toast />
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
  emptyCategoryContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyCategoryText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  searchButton: {
    padding: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  categoryContainer: {
    paddingBottom: 10,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 10,
    borderRadius: 20,
    backgroundColor: '#FFF',
  },
  activeCategoryTab: {
    backgroundColor: '#FF6B6B',
  },
  categoryText: {
    fontSize: 14,
    color: '#666',
  },
  activeCategoryText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  searchResultsHeader: {
    fontSize: 16,
    color: '#666',
    marginBottom: 15,
  },
  noResultsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  noResultsText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
  },
  noResultsSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
  },
  clearSearchButton: {
    marginTop: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#FF6B6B',
    borderRadius: 20,
  },
  clearSearchButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  itemsContainer: {
    paddingBottom: 20,
  },
  itemCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  itemImage: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
  },
  itemContent: {
    padding: 16,
  },
  priceFavoriteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6B6B',
  },
  itemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  itemDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    lineHeight: 20,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  ratingText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
    marginRight: 8,
  },
  deliveryText: {
    fontSize: 14,
    color: '#666',
  },
  prepTime: {
    fontSize: 14,
    color: '#666',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 30,
    maxHeight: '90%',
  },
  modalImage: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  closeButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  favoriteButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  modalHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  modalPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6B6B',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 5,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 15,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#FF6B6B',
  },
  tabText: {
    fontSize: 16,
    color: '#666',
    fontWeight: 'bold',
  },
  activeTabText: {
    color: '#FF6B6B',
  },
  modalDescription: {
    padding: 20,
  },
  descriptionText: {
    fontSize: 15,
    color: '#666',
    lineHeight: 22,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5F5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    marginRight: 10,
  },
  reviewText: {
    fontSize: 14,
    color: '#999',
  },
  reviewsContainer: {
    padding: 20,
  },
  reviewItem: {
    marginBottom: 20,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  reviewName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  reviewRating: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewRatingText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 5,
  },
  reviewContent: {
    fontSize: 14,
    color: '#555',
    marginBottom: 5,
  },
  reviewDate: {
    fontSize: 12,
    color: '#999',
  },
  nutritionContainer: {
    padding: 20,
  },
  nutritionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  nutritionLabel: {
    fontSize: 16,
    color: '#666',
  },
  nutritionValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  nutritionNote: {
    fontSize: 12,
    color: '#999',
    marginTop: 10,
    fontStyle: 'italic',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
  },
  quantityButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FF6B6B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginHorizontal: 15,
    minWidth: 20,
    textAlign: 'center',
  },
  addButton: {
    flex: 1,
    backgroundColor: '#FF6B6B',
    borderRadius: 25,
    paddingVertical: 12,
    marginLeft: 15,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  centeredModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  floatingPaymentModal: {
    width: '90%',
    backgroundColor: '#FFF',
    borderRadius: 15,
    padding: 20,
  },
  orderSummary: {
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  orderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  orderLabel: {
    fontSize: 14,
    color: '#666',
  },
  orderValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#EEE',
  },
  totalText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  totalPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6B6B',
  },
  paymentOptions: {
    marginBottom: 20,
  },
  paymentTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  methodIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F0F8FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  methodDetails: {
    flex: 1,
  },
  methodName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 3,
  },
  methodDescription: {
    fontSize: 14,
    color: '#999',
  },
  payNowButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 25,
    paddingVertical: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  payButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  payButtonAmount: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
    marginLeft: 10,
  },
  processingModal: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  processingText: {
    fontSize: 18,
    color: '#333',
    marginTop: 20,
  },
});

export default MenuScreen;