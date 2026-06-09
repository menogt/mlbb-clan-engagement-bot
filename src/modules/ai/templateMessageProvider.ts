import type { AIProvider, GenerateMessageRequest, NumericRoastLevel, RawGeneratedMessage } from "./ai.types";

const pickFirst = (messages: string[]) => messages[0];

const memberName = (request: GenerateMessageRequest) => request.targetMember?.displayName ?? "Someone";

const reminderTask = (request: GenerateMessageRequest) => request.reminderTitle ?? request.context ?? "the task";

const reminderTemplatesByRoastLevel: Record<NumericRoastLevel, string> = {
  0: "Reminder for {member}: {task}.",
  1: "Reminder for {member}: {task}. Don't forget, commander.",
  2: "Reminder: {task}. Don't disappear like our marksman during team fights.",
  3: "Reminder for {member}: {task}. The clan court is watching your professional delay skills.",
};

const roastTemplatesByLevel: Record<NumericRoastLevel, string[]> = {
  0: ["{member} gets a friendly gameplay reminder: check the map and join the squad."],
  1: ["{member} forgot the map exists for a moment. Happens to the best minions."],
  2: ["{member}'s map awareness has officially entered airplane mode."],
  3: ["{member} farms excuses faster than jungle creeps."],
};

export class TemplateMessageProvider implements AIProvider {
  async generateMessage(request: GenerateMessageRequest): Promise<RawGeneratedMessage> {
    return {
      source: "template",
      text: this.renderTemplate(request),
    };
  }

  private renderTemplate(request: GenerateMessageRequest) {
    const roastLevel = request.roastLevel ?? 2;

    if (request.category === "revival") {
      if (request.inactivityLevel === "severe_inactive") {
        return "Clan revival emergency. Who is alive for a match?";
      }

      if (request.inactivityLevel === "medium_inactive") {
        return "This group is quieter than a jungler after missing retri.";
      }

      return "This group is getting quiet. Did everyone start farming jungle in real life?";
    }

    if (request.category === "reminder") {
      return reminderTemplatesByRoastLevel[roastLevel]
        .replace("{member}", memberName(request))
        .replace("{task}", reminderTask(request));
    }

    if (request.category === "roast") {
      return pickFirst(roastTemplatesByLevel[roastLevel]).replace("{member}", memberName(request));
    }

    if (request.category === "mission") {
      return "Today's clan mission: Win one ranked match without blaming roam. Difficulty: Mythic.";
    }

    if (request.category === "fake_news") {
      return "BREAKING: Moonton confirms this clan's group activity is under investigation.";
    }

    if (request.category === "activity_comment") {
      return "Activity detected. The clan is not fully dead yet.";
    }

    if (request.category === "hype") {
      return "Squad check: lock in, rotate together, and make the enemy wonder why the clan suddenly has teamwork.";
    }

    if (request.category === "weekly_award") {
      return request.context || `${memberName(request)} earned a weekly clan award for suspiciously useful gameplay.`;
    }

    return request.context || "Someone spoke. Nature is healing.";
  }
}
