import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { QuestionInputError, readQuestionUpload } from "@/lib/questionImport";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return Response.json({ error: "Sign in to import questions." }, { status: 401 });
  }

  try {
    return Response.json({ questions: await readQuestionUpload(request) });
  } catch (error) {
    if (error instanceof QuestionInputError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Could not read question CSV:", error);
    return Response.json({ error: "Could not read the CSV. Please try again." }, { status: 500 });
  }
}
