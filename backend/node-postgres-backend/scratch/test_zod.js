import { z } from "zod";

// Updated schema matching products.routes.js
const productSchema = z.object({
  name: z.string().trim().min(1).max(200),
  price: z.coerce.number().positive(),
  originalPrice: z.coerce.number().positive().optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  image: z.string().optional().nullable(), // RELAXED validation
  description: z.string().trim().optional().nullable(),
});

const testData = {
  name: "Test Product",
  price: 100,
  image: "/uploads/1776166190275-61915148.png"
};

try {
  productSchema.parse(testData);
  console.log("Validation passed!");
} catch (error) {
  console.log("Validation FAILED:");
  console.log(JSON.stringify(error.flatten(), null, 2));
}
