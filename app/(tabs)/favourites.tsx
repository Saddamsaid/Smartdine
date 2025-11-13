import { auth, db } from "@/firebase/firebase";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  where
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";

const COLORS = {
  primary: "#FF6B6B",
  primaryLight: "#FFE8E8",
  secondary: "#4A6FA5",
  background: "#F8F9FA",
  card: "#FFFFFF",
  text: "#333333",
  textSecondary: "#666666",
};

interface FavouriteItem {
  id: string;
  name: string;
  imageUrl: string;
  description: string;
  price: number;
  category: string;
}

const FavouritesScreen: React.FC = () => {
  const [favourites, setFavourites] = useState<FavouriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setLoading(false);
        router.push("/auth");
        return;
      }

      // Live listener for favorites
      const favQuery = query(
        collection(db, "favorites"),
        where("userId", "==", user.uid)
      );

      const unsubscribeFavs = onSnapshot(
        favQuery,
        (snapshot) => {
          const favData: FavouriteItem[] = snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            name: docSnap.data().name,
            imageUrl: docSnap.data().imageUrl,
            description: docSnap.data().description,
            price: docSnap.data().price,
            category: docSnap.data().category,
          }));
          setFavourites(favData);
          setLoading(false);
        },
        (error) => {
          console.error(error);
          Alert.alert("Error", "Failed to load favorites");
          setLoading(false);
        }
      );

      return () => unsubscribeFavs();
    });

    return () => unsubscribeAuth();
  }, []);

  const handleRemoveFavourite = async (favId: string) => {
    try {
      await deleteDoc(doc(db, "favorites", favId));
      Alert.alert("Removed", "Item removed from favorites");
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Could not remove item");
    }
  };

  const renderItem = ({ item }: { item: FavouriteItem }) => (
    <View style={styles.card}>
      <Image source={{ uri: item.imageUrl }} style={styles.cardImage} />
      <View style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardCategory}>{item.category}</Text>
            <Text style={styles.cardTitle}>{item.name}</Text>
          </View>
          <TouchableOpacity onPress={() => handleRemoveFavourite(item.id)}>
            <Ionicons name="heart" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
        <Text style={styles.cardDescription}>{item.description}</Text>
        <View style={styles.cardFooter}>
          <Text style={styles.cardPrice}>{item.price}</Text>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={() => router.push("/Menu")}
          >
            <Text style={styles.actionButtonText}>Order Again</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.contentContainer}>
        <View style={styles.headerContainer}>
          <View>
            <Text style={styles.header}>Your Favorites</Text>
            <Text style={styles.subHeader}>{favourites.length} saved items</Text>
          </View>
          <Image 
            source={require("@/assets/images/profile.png")} 
            style={styles.profileIcon} 
          />
        </View>

        {favourites.length > 0 ? (
          <FlatList
            data={favourites}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="fastfood" size={50} color={COLORS.primaryLight} />
            <Text style={styles.emptyText}>No favorite dishes yet</Text>
            <TouchableOpacity 
              style={styles.emptyActionButton} 
              onPress={() => router.push("/Menu")}
            >
              <Text style={styles.emptyActionButtonText}>Browse Menu</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.primaryLight },
  contentContainer: { padding: 20, paddingBottom: 90 },
  headerContainer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  header: { fontSize: 28, fontWeight: "bold", color: COLORS.text },
  subHeader: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  profileIcon: { width: 45, height: 45, borderRadius: 25, borderWidth: 2, borderColor: COLORS.primary },
  card: { backgroundColor: COLORS.card, borderRadius: 15, marginBottom: 15, flexDirection: "row", overflow: "hidden", elevation: 2 },
  cardImage: { width: 120, height: "100%", resizeMode: "cover" },
  cardContent: { flex: 1, padding: 15, justifyContent: "space-between" },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  cardCategory: { fontSize: 12, color: COLORS.primary, fontWeight: "600", marginBottom: 2 },
  cardTitle: { fontSize: 18, fontWeight: "bold", color: COLORS.text },
  cardDescription: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 12, lineHeight: 20 },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardPrice: { fontSize: 16, fontWeight: "bold", color: COLORS.primary },
  actionButton: { backgroundColor: COLORS.primary, paddingVertical: 8, paddingHorizontal: 15, borderRadius: 20 },
  actionButtonText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
  emptyContainer: { alignItems: "center", justifyContent: "center", paddingVertical: 40, backgroundColor: COLORS.card, borderRadius: 15, marginTop: 20 },
  emptyText: { color: COLORS.textSecondary, fontSize: 16, marginTop: 10, marginBottom: 20 },
  emptyActionButton: { backgroundColor: COLORS.primary, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8 },
  emptyActionButtonText: { color: "#FFF", fontWeight: "bold", fontSize: 16 },
  loadingContainer: { justifyContent: "center", alignItems: "center" },
});

export default FavouritesScreen;
