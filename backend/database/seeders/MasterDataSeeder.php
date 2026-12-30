<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/** Branches, categories and products. Prices, costs, GST rates and team sizes are samples: replace them. */
class MasterDataSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('branches')->upsert([
            ['id' => 'ganga-nagar', 'name' => 'Ganga Nagar', 'position' => 0, 'employees' => 19],
            ['id' => 'rt-nagar', 'name' => 'RT Nagar', 'position' => 1, 'employees' => 17],
            ['id' => 'khb-road', 'name' => 'KHB Road', 'position' => 2, 'employees' => 12],
            ['id' => 'kempapura', 'name' => 'Kempapura', 'position' => 3, 'employees' => 13],
            ['id' => 'jakkur', 'name' => 'Jakkur', 'position' => 4, 'employees' => 11],
            ['id' => 'vasanth-nagar', 'name' => 'Vasanth Nagar', 'position' => 5, 'employees' => 16],
            ['id' => 'nagavara', 'name' => 'Nagavara', 'position' => 6, 'employees' => 14],
            ['id' => 'tc-palya', 'name' => 'TC Palya', 'position' => 7, 'employees' => 16],
            ['id' => 'banaswadi', 'name' => 'Banaswadi', 'position' => 8, 'employees' => 15],
        ], ['id'], ['name', 'position']);

        DB::table('categories')->upsert([
            ['id' => 1, 'name' => 'Breads', 'gst' => 0],
            ['id' => 2, 'name' => 'Cakes', 'gst' => 0.05],
            ['id' => 3, 'name' => 'Pastries', 'gst' => 0.05],
            ['id' => 4, 'name' => 'Puffs & Savouries', 'gst' => 0.05],
            ['id' => 5, 'name' => 'Cookies & Biscuits', 'gst' => 0.05],
            ['id' => 6, 'name' => 'Sweets', 'gst' => 0.05],
            ['id' => 7, 'name' => 'Beverages', 'gst' => 0.05],
            ['id' => 8, 'name' => 'Party Supplies', 'gst' => 0.18],
        ], ['id'], ['name', 'gst']);

        DB::table('products')->upsert([
            ['id' => 1, 'sku' => 'GB-001', 'name' => 'Sandwich Bread', 'category_id' => 1, 'price' => 45, 'cost' => 24.75],
            ['id' => 2, 'sku' => 'GB-002', 'name' => 'Brown Bread', 'category_id' => 1, 'price' => 55, 'cost' => 29.7],
            ['id' => 3, 'sku' => 'GB-003', 'name' => 'Milk Bread', 'category_id' => 1, 'price' => 50, 'cost' => 28],
            ['id' => 4, 'sku' => 'GB-004', 'name' => 'Pav (6 pcs)', 'category_id' => 1, 'price' => 30, 'cost' => 15.6],
            ['id' => 5, 'sku' => 'GB-005', 'name' => 'Burger Buns', 'category_id' => 1, 'price' => 40, 'cost' => 20],
            ['id' => 6, 'sku' => 'GB-006', 'name' => 'Garlic Loaf', 'category_id' => 1, 'price' => 90, 'cost' => 40.5],
            ['id' => 7, 'sku' => 'GB-007', 'name' => 'Black Forest Cake ½kg', 'category_id' => 2, 'price' => 420, 'cost' => 180.6],
            ['id' => 8, 'sku' => 'GB-008', 'name' => 'Pineapple Cake ½kg', 'category_id' => 2, 'price' => 400, 'cost' => 168],
            ['id' => 9, 'sku' => 'GB-009', 'name' => 'Chocolate Truffle ½kg', 'category_id' => 2, 'price' => 550, 'cost' => 242],
            ['id' => 10, 'sku' => 'GB-010', 'name' => 'Red Velvet Cake ½kg', 'category_id' => 2, 'price' => 620, 'cost' => 291.4],
            ['id' => 11, 'sku' => 'GB-011', 'name' => 'Butterscotch Cake ½kg', 'category_id' => 2, 'price' => 430, 'cost' => 180.6],
            ['id' => 12, 'sku' => 'GB-012', 'name' => 'Plum Cake', 'category_id' => 2, 'price' => 320, 'cost' => 153.6],
            ['id' => 13, 'sku' => 'GB-013', 'name' => 'Chocolate Pastry', 'category_id' => 3, 'price' => 75, 'cost' => 31.5],
            ['id' => 14, 'sku' => 'GB-014', 'name' => 'Pineapple Pastry', 'category_id' => 3, 'price' => 65, 'cost' => 26.65],
            ['id' => 15, 'sku' => 'GB-015', 'name' => 'Black Forest Pastry', 'category_id' => 3, 'price' => 70, 'cost' => 29.4],
            ['id' => 16, 'sku' => 'GB-016', 'name' => 'Fruit Tart', 'category_id' => 3, 'price' => 85, 'cost' => 49.3],
            ['id' => 17, 'sku' => 'GB-017', 'name' => 'Vanilla Cupcake', 'category_id' => 3, 'price' => 45, 'cost' => 18],
            ['id' => 18, 'sku' => 'GB-018', 'name' => 'Veg Puff', 'category_id' => 4, 'price' => 25, 'cost' => 10],
            ['id' => 19, 'sku' => 'GB-019', 'name' => 'Egg Puff', 'category_id' => 4, 'price' => 30, 'cost' => 13.2],
            ['id' => 20, 'sku' => 'GB-020', 'name' => 'Paneer Puff', 'category_id' => 4, 'price' => 40, 'cost' => 20],
            ['id' => 21, 'sku' => 'GB-021', 'name' => 'Chicken Puff', 'category_id' => 4, 'price' => 45, 'cost' => 23.4],
            ['id' => 22, 'sku' => 'GB-022', 'name' => 'Khara Bun', 'category_id' => 4, 'price' => 20, 'cost' => 7.6],
            ['id' => 23, 'sku' => 'GB-023', 'name' => 'Samosa', 'category_id' => 4, 'price' => 20, 'cost' => 8.4],
            ['id' => 24, 'sku' => 'GB-024', 'name' => 'Veg Roll', 'category_id' => 4, 'price' => 50, 'cost' => 23],
            ['id' => 25, 'sku' => 'GB-025', 'name' => 'Butter Cookies 250g', 'category_id' => 5, 'price' => 120, 'cost' => 51.6],
            ['id' => 26, 'sku' => 'GB-026', 'name' => 'Osmania Biscuits 250g', 'category_id' => 5, 'price' => 110, 'cost' => 46.2],
            ['id' => 27, 'sku' => 'GB-027', 'name' => 'Nankhatai 250g', 'category_id' => 5, 'price' => 100, 'cost' => 40],
            ['id' => 28, 'sku' => 'GB-028', 'name' => 'Choco-chip Cookies 250g', 'category_id' => 5, 'price' => 140, 'cost' => 65.8],
            ['id' => 29, 'sku' => 'GB-029', 'name' => 'Rusk Pack', 'category_id' => 5, 'price' => 70, 'cost' => 30.8],
            ['id' => 30, 'sku' => 'GB-030', 'name' => 'Khara Biscuit 250g', 'category_id' => 5, 'price' => 90, 'cost' => 36.9],
            ['id' => 31, 'sku' => 'GB-031', 'name' => 'Mysore Pak 250g', 'category_id' => 6, 'price' => 160, 'cost' => 88],
            ['id' => 32, 'sku' => 'GB-032', 'name' => 'Dilpasand', 'category_id' => 6, 'price' => 60, 'cost' => 25.8],
            ['id' => 33, 'sku' => 'GB-033', 'name' => 'Kobbari Mithai 250g', 'category_id' => 6, 'price' => 140, 'cost' => 70],
            ['id' => 34, 'sku' => 'GB-034', 'name' => 'Gulab Jamun (4 pcs)', 'category_id' => 6, 'price' => 120, 'cost' => 52.8],
            ['id' => 35, 'sku' => 'GB-035', 'name' => 'Honey Cake Slice', 'category_id' => 6, 'price' => 50, 'cost' => 19],
            ['id' => 36, 'sku' => 'GB-036', 'name' => 'Filter Coffee', 'category_id' => 7, 'price' => 25, 'cost' => 8],
            ['id' => 37, 'sku' => 'GB-037', 'name' => 'Tea', 'category_id' => 7, 'price' => 18, 'cost' => 5.4],
            ['id' => 38, 'sku' => 'GB-038', 'name' => 'Badam Milk', 'category_id' => 7, 'price' => 45, 'cost' => 20.25],
            ['id' => 39, 'sku' => 'GB-039', 'name' => 'Cold Coffee', 'category_id' => 7, 'price' => 80, 'cost' => 30.4],
            ['id' => 40, 'sku' => 'GB-040', 'name' => 'Mineral Water 1L', 'category_id' => 7, 'price' => 20, 'cost' => 14],
            ['id' => 41, 'sku' => 'GB-041', 'name' => 'Birthday Candles', 'category_id' => 8, 'price' => 30, 'cost' => 10.5],
            ['id' => 42, 'sku' => 'GB-042', 'name' => 'Party Poppers', 'category_id' => 8, 'price' => 60, 'cost' => 30],
            ['id' => 43, 'sku' => 'GB-043', 'name' => 'Gift Box', 'category_id' => 8, 'price' => 150, 'cost' => 82.5],
            ['id' => 44, 'sku' => 'GB-044', 'name' => 'Festive Tin', 'category_id' => 8, 'price' => 450, 'cost' => 279],
            ['id' => 45, 'sku' => 'GB-045', 'name' => 'Cake Topper', 'category_id' => 8, 'price' => 80, 'cost' => 32],
        ], ['id'], ['sku', 'name', 'category_id', 'price', 'cost']);
    }
}
