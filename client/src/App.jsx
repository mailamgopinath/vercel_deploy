import React, { lazy, Suspense } from "react";
import "./index.css";
import "./App.css";
import "./theme.css";
import "./animations.css";
import { MotionProvider } from "./motion";
import {BrowserRouter as Router,Routes,Route,Navigate} from "react-router-dom";
import Home from "./pages/Home";
import Shop from "./pages/Shop";
import Category from "./pages/Category";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import Wishlist from "./pages/Wishlist";
import Login from "./pages/Login";
import MyOrders from "./pages/MyOrders";
// The admin panel is loaded only when someone opens it, so the shop stays fast.
const AdminLayout = lazy(() => import("./admin/AdminLayout"));
const Dashboard = lazy(() => import("./admin/Dashboard"));
const AdminProducts = lazy(() => import("./admin/Products"));
const ProductForm = lazy(() => import("./admin/ProductForm"));
const Lists = lazy(() => import("./admin/Lists"));
const AdminOrders = lazy(() => import("./admin/Orders"));
const OrderDetails = lazy(() => import("./admin/OrderDetails"));
const Invoice = lazy(() => import("./admin/Invoice"));
const Customers = lazy(() => import("./admin/Customers"));
const CustomerDetails = lazy(() => import("./admin/CustomerDetails"));
const Inventory = lazy(() => import("./admin/Inventory"));
const LowStock = lazy(() => import("./admin/Inventory").then((m) => ({ default: m.LowStock })));
const Payments = lazy(() => import("./admin/Payments"));
const Returns = lazy(() => import("./admin/Returns"));
const Coupons = lazy(() => import("./admin/Coupons"));
const Banners = lazy(() => import("./admin/Banners"));
const AdminReviews = lazy(() => import("./admin/Reviews"));
const Reports = lazy(() => import("./admin/Reports"));
const Settings = lazy(() => import("./admin/Settings"));
import { CartProvider } from "./CartContext";
import { AuthProvider } from "./AuthContext";
import { WishlistProvider } from "./WishlistContext";
function App() {
    return (
        <MotionProvider>
        <AuthProvider>
        <CartProvider>
            <Router>
                <WishlistProvider>
                <Routes>
                    <Route path="/login" element={<Login />} />

                    {/* Admin panel: every page below shows inside AdminLayout's sidebar */}
                    <Route path="/admin" element={<Suspense fallback={null}><AdminLayout /></Suspense>}>
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<Dashboard />} />
                        <Route path="products" element={<AdminProducts />} />
                        <Route path="products/new" element={<ProductForm />} />
                        <Route path="products/:id/edit" element={<ProductForm />} />
                        <Route path="categories" element={<Lists title="Categories" endpoint="categories" singular="category" withParent />} />
                        <Route path="brands" element={<Lists title="Brands" endpoint="brands" singular="brand" />} />
                        <Route path="sizes" element={<Lists title="Sizes" endpoint="sizes" singular="size" />} />
                        <Route path="colors" element={<Lists title="Colors" endpoint="colors" singular="color" />} />
                        <Route path="orders" element={<AdminOrders />} />
                        <Route path="orders/:id" element={<OrderDetails />} />
                        <Route path="orders/:id/invoice" element={<Invoice />} />
                        <Route path="customers" element={<Customers />} />
                        <Route path="customers/:id" element={<CustomerDetails />} />
                        <Route path="inventory" element={<Inventory />} />
                        <Route path="inventory/low-stock" element={<LowStock />} />
                        <Route path="payments" element={<Payments />} />
                        <Route path="returns" element={<Returns />} />
                        <Route path="coupons" element={<Coupons />} />
                        <Route path="banners" element={<Banners />} />
                        <Route path="reviews" element={<AdminReviews />} />
                        <Route path="reports" element={<Reports />} />
                        <Route path="settings" element={<Settings />} />
                    </Route>

                    <Route path="/" element={<Home />} />
                    <Route path="/shop" element={<Shop />} />
                    <Route path="/men" element={<Category category="men" />} />
                    <Route path="/women" element={<Category category="women" />} />
                    <Route path="/kids" element={<Category category="kids" />} />
                    <Route path="/product/:id" element={<ProductDetails />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/orders" element={<MyOrders />} />
                    <Route path="/wishlist" element={<Wishlist />} />
                </Routes>
                </WishlistProvider>
            </Router>
        </CartProvider>
        </AuthProvider>
        </MotionProvider>
    );
}
export default App;