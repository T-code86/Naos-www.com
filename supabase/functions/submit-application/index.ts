import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders, getServiceClient, jsonResponse, makeReference } from "../_shared/supabase-client.ts";

const ALLOWED_MEMBER_DOCUMENTS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/pdf": "pdf",
};
const MAX_MEMBER_DOCUMENT_SIZE = 5 * 1024 * 1024;

function hasExpectedSignature(bytes: Uint8Array, contentType: string): boolean {
  if (contentType === "application/pdf") {
    return new TextDecoder().decode(bytes.subarray(0, 5)) === "%PDF-";
  }
  if (contentType === "image/png") {
    return [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value);
  }
  return contentType === "image/jpeg" && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  const isMultipart = req.headers.get("content-type")?.toLowerCase().includes("multipart/form-data") || false;
  let body: Record<string, unknown>;
  let memberDocument: File | null = null;

  if (isMultipart) {
    const formData = await req.formData().catch(() => null);
    if (!formData) return jsonResponse({ error: "Invalid form submission." }, 400);
    body = {};
    for (const [key, value] of formData.entries()) {
      if (typeof value === "string") body[key] = value;
    }
    const document = formData.get("student_id_document");
    if (document instanceof File) memberDocument = document;
  } else {
    const parsedBody = await req.json().catch(() => null);
    if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
      return jsonResponse({ error: "Invalid application submission." }, 400);
    }
    body = parsedBody as Record<string, unknown>;
  }

  const kind = String(body.kind || "");
  if (!["member", "volunteer", "leadership_interest"].includes(kind)) {
    return jsonResponse({ error: "Invalid application type." }, 400);
  }

  const supabase = getServiceClient();

  if (kind === "member") {
    const firstName = String(body.first_name || "").trim();
    const lastName = String(body.last_name || "").trim();
    const fullName = `${firstName} ${lastName}`.trim();
    const email = String(body.email || "").trim();
    const phone = String(body.phone || "").trim();
    const institution = String(body.institution || "").trim();
    const course = String(body.course_of_study || "").trim();
    const academicLevel = String(body.academic_level || "").trim();
    const community = String(body.community_info || "").trim();
    const matriculationNumber = String(body.matriculation_number || "").trim();
    const membershipCategory = String(body.membership_category || "");

    if (!isMultipart || !memberDocument) return jsonResponse({ error: "Upload a Student ID or Admission Letter." }, 400);
    if (!firstName || !lastName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !phone
      || !institution || !course || !academicLevel || !community || !matriculationNumber
      || body.constitution_confirmed !== "true"
      || !["Undergraduate", "Postgraduate"].includes(membershipCategory)) {
      return jsonResponse({ error: "Complete all required membership fields and accept the NAOS Constitution." }, 400);
    }

    const extension = ALLOWED_MEMBER_DOCUMENTS[memberDocument.type];
    if (!extension || memberDocument.size < 1 || memberDocument.size > MAX_MEMBER_DOCUMENT_SIZE) {
      return jsonResponse({ error: "Use a PDF, JPEG, or PNG file no larger than 5 MB." }, 400);
    }
    const documentBytes = new Uint8Array(await memberDocument.arrayBuffer());
    if (!hasExpectedSignature(documentBytes, memberDocument.type)) {
      return jsonResponse({ error: "The uploaded file does not match its declared format." }, 400);
    }

    const referenceCode = makeReference("NAOS-MEM");
    const documentPath = `members/${referenceCode}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("membership-documents")
      .upload(documentPath, documentBytes, { contentType: memberDocument.type, upsert: false });
    if (uploadError) {
      console.error("Unable to store membership verification document.", uploadError);
      return jsonResponse({ error: "Unable to store your document. Please try again later." }, 500);
    }

    const { error: insertError } = await supabase.from("members").insert({
      reference_code: referenceCode,
      full_name: fullName,
      email,
      phone,
      institution,
      department: course,
      course_of_study: course,
      academic_level: academicLevel,
      community_info: community,
      membership_category: membershipCategory,
      matriculation_number: matriculationNumber,
      constitution_confirmed: true,
      student_id_document_path: documentPath,
      student_id_document_name: memberDocument.name.slice(0, 255),
      status: "pending",
    });

    if (insertError) {
      console.error("Unable to save membership application.", insertError);
      const { error: cleanupError } = await supabase.storage.from("membership-documents").remove([documentPath]);
      if (cleanupError) console.error("Unable to remove orphaned membership document.", cleanupError);
      return jsonResponse({ error: "Unable to save your application. Please try again later." }, 500);
    }

    return jsonResponse({ reference_code: referenceCode });
  }

  if (!body.full_name || !body.email || !body.phone) return jsonResponse({ error: "Missing fields." }, 400);
  const referenceCode = makeReference(kind === "leadership_interest" ? "NAOS-LDR" : "NAOS-VOL");
  const { error } = await supabase.from("volunteer_applications").insert({
    reference_code: referenceCode,
    application_kind: kind === "leadership_interest" ? "leadership_interest" : "volunteer",
    full_name: body.full_name,
    email: body.email,
    phone: body.phone,
    preferred_area_or_position: body.preferred_area_or_position || "Volunteer",
    motivation_statement: body.motivation_statement || null,
    status: "pending",
  });
  if (error) {
    console.error("Unable to save volunteer application.", error);
    return jsonResponse({ error: "Unable to save your application. Please try again later." }, 500);
  }

  return jsonResponse({ reference_code: referenceCode });
});
