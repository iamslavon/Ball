using Ball.Application.Results;

namespace Ball.Api.Controllers.Api;

/// <param name="Improved">Whether the submitted time became the new best.</param>
public sealed record SubmitTimeResponse(bool Improved, BestTimeView Best);
