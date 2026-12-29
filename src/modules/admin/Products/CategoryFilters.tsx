"use client";
import { useState } from "react";
import { field } from "../styles";
export default function CategoryFilters({
  categories,
  initialParent,
  initialCategory,
}: {
  categories: { id: string; name: string; parent: string }[];
  initialParent: string;
  initialCategory: string;
}) {
  const [parent, setParent] = useState(initialParent),
    [category, setCategory] = useState(initialCategory);
  return (
    <>
      <select
        name="parent"
        aria-label="Danh mục chính"
        value={parent}
        className={field}
        onChange={(e) => {
          setParent(e.target.value);
          setCategory("");
        }}
      >
        <option value="">Tất cả nhóm</option>
        <option>NAM</option>
        <option>NỮ</option>
      </select>
      <select
        name="category"
        aria-label="Danh mục con"
        className={field}
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        <option value="">Tất cả danh mục</option>
        {categories
          .filter((c) => !parent || c.parent === parent)
          .map((c) => (
            <option value={c.id} key={c.id}>
              {!parent && c.parent + " / "}
              {c.name}
            </option>
          ))}
      </select>
    </>
  );
}
