export interface BotMessageAction {
  type: string;
  label: string;
  url?: string;
  postback?: string;
  text?: string;
  camera?: boolean;
  cameraRoll?: boolean;
  location?: boolean;
}

export interface BotTextMessageContent {
  type: 'text';
  text: string;
}

export interface BotLinkMessageContent {
  type: 'link';
  contentText: string;
  linkText: string;
  link: string;
}

export interface BotButtonTemplateContent {
  type: 'button_template';
  contentText: string;
  actions: BotMessageAction[];
}

export type BotMessageContent =
  | BotTextMessageContent
  | BotLinkMessageContent
  | BotButtonTemplateContent
  | Record<string, any>;

export type BotSendMessageResponse = Record<string, unknown>;
