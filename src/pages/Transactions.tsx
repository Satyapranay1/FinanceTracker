"use client";

import React, { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Edit, X } from "lucide-react";
import { toast } from "sonner";

export default function Transactions() {

  const [transactions, setTransactions] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [loading, setLoading] = useState(true);
  const backendURL = `${import.meta.env.REACT_APP_BACKEND}/api/transactions`;

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0],
    category: "",
    description: "",
    amount: "",
    type: "expense",
  });

  // Fetch all transactions
  const fetchTransactions = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${backendURL}/all`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 403) {
        toast.error("Access forbidden. Please login again.");
        return;
      }

      const data = await res.json();
      const mapped = data.map((t) => ({
        ...t,
        type: t.transactionType?.toLowerCase() || "expense",
      }));
      setTransactions(mapped);
      setLoading(false);
    } catch (err) {
      toast.error("Error fetching transactions");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // Handle form submit (Add/Edit)
  const handleSubmit = async () => {
    try {
      const { date, category, description, amount, type } = formData;

      // Validate all fields
      if (!date || !category || !description || !amount || !type) {
        toast.error("All fields are required.");
        return;
      }
      if (parseFloat(amount) <= 0) {
        toast.error("Amount must be greater than 0.");
        return;
      }

      const token = localStorage.getItem("token");
      const payload = {
        date: new Date(date).toISOString(),
        category,
        description,
        amount: parseFloat(amount),
        transactionType: type.toUpperCase(),
      };

      const url = editingTransaction
        ? `${backendURL}/update/${editingTransaction.id}`
        : `${backendURL}/add`;
      const method = editingTransaction ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to save transaction");

      toast.success(
        `Transaction ${editingTransaction ? "updated" : "added"} successfully`
      );
      setShowModal(false);
      setEditingTransaction(null);
      setFormData({
        date: new Date().toISOString().split("T")[0],
        category: "",
        description: "",
        amount: "",
        type: "expense",
      });
      fetchTransactions();
    } catch (err) {
      toast.error("Error saving transaction");
    }
  };

  // Handle Delete
  const handleDelete = async (id) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${backendURL}/delete/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to delete transaction");
      toast.success("Transaction deleted");
      fetchTransactions();
    } catch {
      toast.error("Error deleting transaction");
    }
  };

  // Open Edit Modal
  const openEditForm = (transaction) => {
    setEditingTransaction(transaction);
    setFormData({
      date: transaction.date?.split("T")[0],
      category: transaction.category,
      description: transaction.description,
      amount: transaction.amount,
      type: transaction.type?.toLowerCase() || "expense",
    });
    setShowModal(true);
  };

  // Handle Input Change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      <main className="flex-1 mt-[64px] p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Transactions</h1>
          <Button
            onClick={() => {
              setEditingTransaction(null);
              setFormData({
                date: new Date().toISOString().split("T")[0],
                category: "",
                description: "",
                amount: "",
                type: "expense",
              });
              setShowModal(true);
            }}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" /> Add Transaction
          </Button>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 flex items-center justify-center bg-black/60 z-50">
            <div className="bg-card dark:bg-gray-900 border rounded-lg shadow-lg w-full max-w-md p-6 relative animate-scale-in">
              <button
                className="absolute top-3 right-3 text-gray-400 hover:text-red-500"
                onClick={() => setShowModal(false)}
              >
                <X className="h-5 w-5" />
              </button>

              <h2 className="text-xl font-semibold mb-4">
                {editingTransaction ? "Edit Transaction" : "Add Transaction"}
              </h2>

              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium">Date</label>
                  <Input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Category</label>
                  <Select
                    name="category"
                    value={formData.category}
                    onValueChange={(val) =>
                      setFormData((prev) => ({ ...prev, category: val }))
                    }
                    required
                  >
                    <SelectTrigger className="w-full mt-1">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Food & Dining">Food & Dining</SelectItem>
                      <SelectItem value="Transport">Transport</SelectItem>
                      <SelectItem value="Entertainment">Entertainment</SelectItem>
                      <SelectItem value="Bills">Bills</SelectItem>
                      <SelectItem value="Income">Income</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium">Description</label>
                  <Input
                    name="description"
                    placeholder="Description"
                    value={formData.description}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Amount</label>
                  <Input
                    type="number"
                    name="amount"
                    placeholder="Enter amount"
                    value={formData.amount}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Type</label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    required
                    className="w-full border rounded-md px-3 py-2 bg-background"
                  >
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-5">
                <Button variant="outline" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit}>
                  {editingTransaction ? "Update" : "Add"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Transactions Table */}
        <div className="rounded-lg border bg-card dark:bg-gray-800 shadow-md animate-scale-in">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6">
                    Loading transactions...
                  </TableCell>
                </TableRow>
              ) : transactions.length > 0 ? (
                transactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell>
                      {new Date(transaction.date).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{transaction.category}</TableCell>
                    <TableCell>{transaction.description || "-"}</TableCell>
                    <TableCell>
                      <Badge
                        className={
                          transaction.type === "income"
                            ? "bg-green-600 text-white"
                            : "bg-red-600 text-white"
                        }
                      >
                        {transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      <span
                        className={
                          transaction.type === "income"
                            ? "text-green-600"
                            : "text-red-600"
                        }
                      >
                        {transaction.type === "income" ? "+" : "-"}₹
                        {Number(transaction.amount).toFixed(2)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => openEditForm(transaction)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="icon"
                          onClick={() => handleDelete(transaction.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6">
                    No transactions found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </main>
    </div>
  );
}
