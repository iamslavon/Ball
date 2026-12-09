namespace Ball.Application.Results;

public sealed class GetBestTimeHandler(IBestTimeStore times)
{
    public async Task<BestTimeView?> HandleAsync(int userId, int trackId, CancellationToken cancellationToken) =>
        await times.FindAsync(userId, trackId, cancellationToken) is { } best ? BestTimeView.From(best) : null;
}
