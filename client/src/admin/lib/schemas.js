// Form rules (checked in the browser). The server checks them again.
import { z } from "zod";

const text = z.string().trim();

// Number inputs give us text, so we check the text.
const wholeNumber = (message, min = 0) =>
  text.min(1, "This field is required").refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) >= min), message);

const webAddress = text.refine(
  (v) => v === "" || /^(https?:\/\/|\/uploads\/)\S+$/.test(v),
  "Enter a web address starting with http:// or https://"
);

export const productSchema = z
  .object({
    name: text
      .min(1, "Product name is required")
      .min(3, "Product name must be at least 3 characters")
      .max(100, "Product name can be at most 100 characters"),
    description: text.min(1, "Description is required").min(10, "Description must be at least 10 characters"),
    category: text.min(1, "Category is required"),
    sub_category: text,
    brand: text,
    old_price: text
      .min(1, "Price is required")
      .refine((v) => v === "" || Number(v) >= 1, "Price must be a number, 1 or more"),
    sale_price: text.refine((v) => v === "" || Number(v) >= 1, "Discount price must be a number, 1 or more"),
    stock: wholeNumber("Stock must be a whole number, 0 or more"),
    size: text,
    color: text,
    status: z.enum(["active", "inactive"]),
    featured: z.boolean(),
    image_url: webAddress,
  })
  .superRefine((values, context) => {
    const price = Number(values.old_price);
    const sale = Number(values.sale_price);
    if (values.sale_price === "" || !(price >= 1) || !(sale >= 1)) return;
    if (sale > price) {
      context.addIssue({ code: "custom", path: ["sale_price"], message: "Discount price can't be more than the price" });
    } else if (sale < price * 0.1) {
      context.addIssue({ code: "custom", path: ["sale_price"], message: "The discount can't be more than 90%" });
    }
  });

export const couponSchema = z.object({
  code: text.min(1, "Code is required").max(30, "Code can be at most 30 characters").regex(/^\S*$/, "No spaces in the code"),
  discount_percent: text
    .min(1, "Discount is required")
    .refine((v) => v === "" || (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 90), "Discount must be a whole number from 1 to 90"),
  min_order: wholeNumber("Must be a whole number, 0 or more"),
  max_uses: text.refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) >= 1), "Must be 1 or more, or empty"),
  expires_at: text,
  active: z.enum(["1", "0"]),
});

export const bannerSchema = z.object({
  title: text.min(1, "Title is required").max(150, "Title can be at most 150 characters"),
  subtitle: text.max(250, "Subtitle can be at most 250 characters"),
  link: text.max(250, "Link can be at most 250 characters"),
  sort_order: text.regex(/^-?\d+$/, "Must be a whole number"),
  active: z.enum(["1", "0"]),
  image_url: webAddress,
});

export const customerSchema = z.object({
  name: text.min(2, "Name must be at least 2 characters").max(100, "Name can be at most 100 characters"),
  email: text.min(1, "Email is required").max(150).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address"),
  phone: text.refine((v) => v === "" || /^\+?[0-9 ()-]{7,20}$/.test(v), "Enter a valid phone number"),
  status: z.enum(["active", "inactive"]),
});

export const stockSchema = z.object({
  product_id: text.min(1, "Choose a product"),
  size: text.min(1, "Choose a size"),
  color: text.min(1, "Choose a color"),
  stock: wholeNumber("Stock must be a whole number, 0 or more"),
});

// Put the server's field errors under the right inputs.
export function applyServerErrors(error, setError) {
  const errors = error.response?.data?.errors || {};
  for (const [field, message] of Object.entries(errors)) setError(field, { type: "server", message });
}
