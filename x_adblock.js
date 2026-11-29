/**
 * Quantumult X - X (Twitter) 去广告与信息流净化脚本
 * 支持：推广广告 / 推荐关注 / Premium 订阅提示
 */

const CONFIG = {
  removePromoted: true,      // 去除推广推文与广告位
  removeWhoToFollow: true,   // 去除「推荐关注 / 推荐订阅」模块
  removePremiumUpsell: true  // 去除 Premium 订阅与认证提示卡片
};

if (!$response || !$response.body) {
  $done({});
} else {
  try {
    const obj = JSON.parse($response.body);
    cleanTimeline(obj);
    $done({ body: JSON.stringify(obj) });
  } catch (e) {
    $done({});
  }
}

function shouldRemove(item) {
  if (!item || typeof item !== "object") return false;

  const entryId = typeof item.entryId === "string" ? item.entryId.toLowerCase() : "";
  // 跳过分页游标，避免影响上滑/下拉加载更多
  if (entryId.startsWith("cursor-")) return false;

  const component = (
    item.content?.clientEventInfo?.component ||
    item.item?.clientEventInfo?.component ||
    ""
  ).toLowerCase();

  const itemType =
    item.content?.itemContent?.itemType ||
    item.item?.itemContent?.itemType ||
    "";

  // 1. 推广推文 / 广告位
  if (CONFIG.removePromoted) {
    if (
      entryId.startsWith("promoted-") ||
      entryId.includes("promoted-tweet") ||
      item.promotedMetadata ||
      item.content?.itemContent?.promotedMetadata ||
      item.item?.itemContent?.promotedMetadata ||
      component.includes("promoted")
    ) {
      return true;
    }
  }

  // 2. 推荐关注 / 推荐订阅模块
  if (CONFIG.removeWhoToFollow) {
    if (
      entryId.startsWith("who-to-follow-") ||
      entryId.startsWith("who-to-subscribe-") ||
      entryId.startsWith("connect-module-") ||
      component.includes("who_to_follow") ||
      component.includes("who_to_subscribe")
    ) {
      return true;
    }
  }

  // 3. Premium 订阅 / 认证推广提示卡片
  if (CONFIG.removePremiumUpsell) {
    if (
      entryId.startsWith("messageprompt-") ||
      entryId.includes("premium") ||
      entryId.includes("upsell") ||
      component.includes("upsell") ||
      component.includes("premium") ||
      component.includes("get_verified") ||
      itemType === "TimelineMessagePrompt"
    ) {
      return true;
    }
  }

  return false;
}

function cleanTimeline(node) {
  if (!node || typeof node !== "object") return;

  if (Array.isArray(node)) {
    for (let i = node.length - 1; i >= 0; i--) {
      if (shouldRemove(node[i])) {
        node.splice(i, 1);
      } else {
        cleanTimeline(node[i]);
      }
    }
    return;
  }

  for (const key of Object.keys(node)) {
    if (node[key] && typeof node[key] === "object") {
      cleanTimeline(node[key]);
    }
  }
}
