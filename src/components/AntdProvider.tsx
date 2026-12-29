"use client";

import React from "react";
import { ConfigProvider, theme as antdTheme } from "antd";
import { useStore } from "./StoreProvider";

/**
 * Route-scoped Ant Design Theme Provider.
 * Mounted only in `/admin` and specific form routes that use Ant Design components,
 * keeping `antd` (~200KB) completely out of the public storefront initial JS bundle.
 */
export function AntdProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useStore();

  return (
    <ConfigProvider
      theme={{
        algorithm:
          theme === "dark"
            ? antdTheme.darkAlgorithm
            : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: theme === "dark" ? "#f2b134" : "#b86e00",
          colorBgContainer: theme === "dark" ? "#12233b" : "#ffffff",
          colorBgElevated: theme === "dark" ? "#0e1c30" : "#ffffff",
          colorBorder: theme === "dark" ? "#1d3352" : "#b7c6e1",
          colorText: theme === "dark" ? "#eef3fb" : "#0f1b33",
          colorTextPlaceholder: theme === "dark" ? "#9cb0cb" : "#64748b",
          borderRadius: 10,
          fontFamily: "var(--font-inter), Inter, system-ui, sans-serif",
        },
      }}
    >
      {children}
    </ConfigProvider>
  );
}
